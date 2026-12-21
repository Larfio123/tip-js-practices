import assert from "node:assert/strict";
import { once } from "node:events";
import { createApiServer } from "../api/server.mjs";
import { ApiError, buildUrl, createApiClient } from "../src/api-client.js";
import { createTaskApi } from "../src/task-api.js";
import { variantFilters } from "../src/variant.js";
import { loadPartialData } from "../src/partial-data.js";

const server = createApiServer();
server.listen(0, "127.0.0.1");
await once(server, "listening");
try {
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  const client = createApiClient({ baseUrl });
  const api = createTaskApi(client);
  const ids = result => result.tasks.map(task => task.id);

  const filters = { completed: true, categoryId: 2, q: "  УчЕбНыЙ API " };
  const selected = await api.getTasks(filters);
  assert.deepEqual(ids(selected), [16]);
  console.log("OK 1. Поиск с пробелом, статусом и категорией:", ids(selected));

  await assert.rejects(client.requestJson("/categories/999"), error =>
    error instanceof ApiError && error.kind === "http" &&
    error.status === 404 && error.code === "CATEGORY_NOT_FOUND");
  console.log("OK 2. Нет категории 999: 404 CATEGORY_NOT_FOUND");

  const controller = new AbortController();
  controller.abort();
  let calls = 0;
  const probe = createApiClient({ baseUrl, fetchFn: () => { calls += 1; } });
  await assert.rejects(probe.requestJson("/tasks", { signal: controller.signal }), { kind: "aborted" });
  assert.equal(calls, 0);
  console.log("OK 3. Сигнал отменён до запроса. Вызовов fetch:", calls);

  const variant = await api.getTasks(variantFilters);
  assert.deepEqual(ids(variant), [7, 16]);
  assert.equal(variant.meta.total, 2);
  console.log("OK 4. Вариант 7:", ids(variant), "meta.total:", variant.meta.total);

  const query = Object.freeze({ q: "проверка & тест", completed: false, page: 0, skip: "", a: null, b: undefined });
  const url = new URL(buildUrl(baseUrl + "/", "/tasks", query));
  assert.deepEqual(Object.fromEntries(url.searchParams), { q: query.q, completed: "false", page: "0" });
  console.log("OK 5. Кодирование:", url.search);

  for (const [failTasks, failCategories] of [[false, false], [true, false], [false, true], [true, true]]) {
    const fail = () => client.requestJson("/debug/error");
    const result = await loadPartialData({
      getTasks: failTasks ? fail : api.getTasks,
      getCategories: failCategories ? fail : api.getCategories,
    }, variantFilters);
    assert.equal(result.tasks.ok, !failTasks);
    assert.equal(result.categories.ok, !failCategories);
    if (!failTasks) assert.deepEqual(ids(result.tasks.value), [7, 16]);
    if (!failCategories) assert.equal(result.categories.value.length, 3);
    for (const part of [result.tasks, result.categories]) {
      if (!part.ok) {
        assert.equal(part.error.kind, "http");
        assert.equal(part.error.status, 503);
        assert.equal(part.error.code, "SERVICE_UNAVAILABLE");
      }
    }
    console.log("OK allSettled. Задачи:", result.tasks.ok ? ids(result.tasks.value) : result.tasks.error.code,
      "Категории:", result.categories.ok ? result.categories.value.length : result.categories.error.code);
  }
} finally {
  server.close();
}
