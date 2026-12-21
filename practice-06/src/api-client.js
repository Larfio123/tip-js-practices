export class ApiError extends Error {
  constructor(message, {
    kind,
    status = null,
    code = null,
    details = null,
    url = null,
    cause,
  } = {}) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.details = details;
    this.url = url;
  }
}

// Создаёт URL относительно baseUrl и добавляет непустые параметры query.
// Значения кодируются средствами URL и URLSearchParams, а не вручную.
export function buildUrl(baseUrl, path, query = {}) {
  if (typeof baseUrl !== "string" || /[?#]/.test(baseUrl)) {
    throw new TypeError("Нужен адрес API без параметров и фрагмента.");
  }
  const url = new URL(baseUrl);
  if (!["http:", "https:"].includes(url.protocol)) throw new TypeError("Нужен HTTP или HTTPS.");
  if (typeof path !== "string" || !path.trim() || /[?#\\]/.test(path) ||
      /^[a-z][a-z0-9+.-]*:/i.test(path.trim()) || path.startsWith("//")) {
    throw new TypeError("Укажите относительный путь.");
  }
  if (!query || ![Object.prototype, null].includes(Object.getPrototypeOf(query))) {
    throw new TypeError("Параметры запроса должны быть объектом.");
  }
  url.pathname = url.pathname.replace(/\/+$/, "") + "/" + path.replace(/^\/+/, "");
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(name, String(value));
    }
  }
  return url.href;
}

function checkTimeout(ms) {
  if (!Number.isInteger(ms) || ms < 1 || ms > 2147483647) {
    throw new TypeError("Введите положительное целое время ожидания в миллисекундах.");
  }
}

export function createApiClient({ baseUrl, fetchFn = globalThis.fetch, timeoutMs = 3000 } = {}) {
  buildUrl(baseUrl, "/");
  checkTimeout(timeoutMs);
  if (typeof fetchFn !== "function") throw new TypeError("Укажите функцию fetch.");

  async function requestJson(path, { method = "GET", body, query, signal, timeoutMs: limit = timeoutMs } = {}) {
    const url = buildUrl(baseUrl, path, query);
    checkTimeout(limit);
    method = method.toUpperCase();
    if (!["GET", "POST", "PATCH", "DELETE"].includes(method)) {
      throw new TypeError("Недопустимый HTTP-метод.");
    }
    const headers = { Accept: "application/json" };
    const options = { method, headers };
    if (body !== undefined) {
      if (method === "GET") throw new TypeError("GET не допускает тело запроса.");
      options.body = JSON.stringify(body);
      if (options.body === undefined) throw new TypeError("Ожидалось значение JSON.");
      headers["Content-Type"] = "application/json";
    }
    const timer = AbortSignal.timeout(limit);
    const combined = signal ? AbortSignal.any([signal, timer]) : timer;

    function failure(cause, kind, message) {
      if (combined.aborted) {
        const expired = timer.aborted && combined.reason === timer.reason;
        kind = expired ? "timeout" : "aborted";
        message = expired ? "Истекло время ожидания ответа." : "Запрос отменён.";
      }
      return new ApiError(message, { kind, url, cause });
    }

    let response;
    try {
      combined.throwIfAborted();
      response = await fetchFn(url, {
        ...options, signal: combined,
      });
    } catch (cause) {
      throw failure(cause, "network", "Нет связи с сервером.");
    }
    if (!(response instanceof Response)) {
      throw new ApiError("Ожидался объект Response.", { kind: "invalid-response", url });
    }
    const status = response.status;
    if (!response.ok) {
      let problem;
      try {
        const payload = await response.json();
        problem = payload?.error;
      } catch (cause) {
        if (combined.aborted) throw failure(cause);
        // Для текстового ответа достаточно сохранить HTTP-статус.
      }
      const message = typeof problem?.message === "string" && problem.message.trim()
        ? problem.message : `HTTP ${status}`;
      throw new ApiError(message, {
        kind: "http", status, url, code: problem?.code, details: problem?.details,
      });
    }
    if (status === 204) return null;
    const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (type !== "application/json" && !type?.endsWith("+json")) {
      throw new ApiError("Ожидался ответ JSON.", { kind: "invalid-response", status, url });
    }
    try {
      return await response.json();
    } catch (cause) {
      throw failure(cause, "invalid-response", "Не удалось разобрать JSON.");
    }
  }

  return { requestJson };
}
