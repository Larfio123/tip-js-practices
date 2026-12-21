import { ApiError } from "./api-client.js";

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);
const ALLOWED_FILTERS = new Set(["completed", "priority", "categoryId", "q"]);

function invalidResponse(message) {
  return new ApiError(message, { kind: "invalid-response" });
}

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isTask(value) {
  return Boolean(
    value
    && typeof value === "object"
    && isPositiveSafeInteger(value.id)
    && typeof value.title === "string"
    && value.title.trim().length >= 1
    && value.title.trim().length <= 100
    && typeof value.completed === "boolean"
    && ALLOWED_PRIORITIES.has(value.priority)
    && isPositiveSafeInteger(value.categoryId),
  );
}

function isCategory(value) {
  return Boolean(
    value
    && typeof value === "object"
    && isPositiveSafeInteger(value.id)
    && typeof value.name === "string"
    && value.name.trim().length >= 1
    && value.name.trim().length <= 100,
  );
}

function normalizeFilters(filters) {
  if (!filters || ![Object.prototype, null].includes(Object.getPrototypeOf(filters))) {
    throw new TypeError("Фильтры должны быть объектом.");
  }
  const query = {};
  for (const [name, value] of Object.entries(filters)) {
    if (!ALLOWED_FILTERS.has(name)) throw new TypeError("Неизвестный фильтр: " + name);
    if (name === "completed" && typeof value !== "boolean") throw new TypeError("Неверный статус.");
    if (name === "priority" && !ALLOWED_PRIORITIES.has(value)) throw new TypeError("Неверный приоритет.");
    if (name === "categoryId" && !isPositiveSafeInteger(value)) throw new TypeError("Неверная категория.");
    if (name === "q") {
      if (typeof value !== "string" || value.trim().length > 100) throw new TypeError("Неверный запрос.");
      if (value.trim()) query.q = value.trim();
    } else {
      query[name] = value;
    }
  }
  return query;
}

function checkCollection(payload, valid) {
  const items = payload?.data;
  if (!Array.isArray(items) || !items.every(valid) || payload.meta?.total !== items.length) {
    throw invalidResponse("Неверная структура коллекции или число записей.");
  }
  if (new Set(items.map(item => item.id)).size !== items.length) {
    throw invalidResponse("В коллекции повторяются идентификаторы.");
  }
}

export function createTaskApi(client) {
  if (typeof client?.requestJson !== "function") throw new TypeError("Нужен метод requestJson.");

  async function getTasks(filters = {}, { signal } = {}) {
    const query = normalizeFilters(filters);
    const payload = await client.requestJson("/tasks", { query, signal });
    checkCollection(payload, isTask);
    return { tasks: payload.data, meta: payload.meta };
  }

  async function getCategories({ signal } = {}) {
    const payload = await client.requestJson("/categories", { signal });
    checkCollection(payload, isCategory);
    return payload.data;
  }

  async function loadInitialData(filters = {}, options) {
    const [result, categories] = await Promise.all([getTasks(filters, options), getCategories(options)]);
    return { ...result, categories };
  }

  function taskPath(id) {
    if (!isPositiveSafeInteger(id)) throw new TypeError("Некорректный id задачи.");
    return "/tasks/" + id;
  }

  function unpack(payload, id) {
    if (!isTask(payload?.data) || (id !== undefined && payload.data.id !== id)) {
      throw invalidResponse("Неверная задача.");
    }
    return payload.data;
  }

  async function getTaskById(id, { signal } = {}) {
    return unpack(await client.requestJson(taskPath(id), { signal }), id);
  }

  async function createTask(draft, { signal } = {}) {
    return unpack(await client.requestJson("/tasks", { method: "POST", body: draft, signal }));
  }

  async function updateTask(id, changes, { signal } = {}) {
    return unpack(await client.requestJson(taskPath(id), { method: "PATCH", body: changes, signal }), id);
  }

  async function setTaskCompleted(id, completed, options) {
    if (typeof completed !== "boolean") throw new TypeError("Некорректный статус.");
    return updateTask(id, { completed }, options);
  }

  async function deleteTask(id, { signal } = {}) {
    const result = await client.requestJson(taskPath(id), { method: "DELETE", signal });
    if (result !== null) throw invalidResponse("Ожидался пустой ответ после удаления.");
    return null;
  }

  async function resetDemoData({ signal } = {}) {
    const { data } = await client.requestJson("/debug/reset", { method: "POST", signal }) ?? {};
    if (data?.reset !== true || !Number.isSafeInteger(data.total) || data.total < 0) {
      throw invalidResponse("Сервер не подтвердил сброс данных.");
    }
    return data;
  }

  return { getTasks, getTaskById, getCategories, loadInitialData, createTask,
    updateTask, setTaskCompleted, deleteTask, resetDemoData };
}
