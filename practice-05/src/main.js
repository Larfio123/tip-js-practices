import { ApiError, buildUrl, createApiClient } from "./api-client.js";
import { createTaskApi } from "./task-api.js";
import { variantFilters, variantNumber } from "./variant.js";

const baseUrl = process.env.API_URL ?? "http://127.0.0.1:5505/api";

function describeError(error) {
  if (!(error instanceof ApiError)) return error.message;
  const parts = [error.kind, error.message];
  if (error.status !== null) parts.push(`HTTP ${error.status}`);
  if (error.code !== null) parts.push(error.code);
  if (error.details !== null) parts.push(JSON.stringify(error.details));
  return parts.join(" | ");
}

function display(label, filters, tasks, categories, meta) {
  const names = new Map(categories.map(item => [item.id, item.name]));
  console.log("\n" + label);
  console.log("URL:", buildUrl(baseUrl, "/tasks", filters));
  console.log("id:", tasks.map(task => task.id), "meta.total:", meta.total);
  console.table(tasks.map(task => ({
    id: task.id, title: task.title, completed: task.completed,
    priority: task.priority, category: names.get(task.categoryId),
  })));
}

try {
  const client = createApiClient({ baseUrl, timeoutMs: 2000 });
  const api = createTaskApi(client);
  const filters = { completed: false, priority: "high" };
  const { tasks, categories, meta } = await api.loadInitialData(filters);
  console.log("Категории:", categories.map(item => item.name).join(", "));
  display("Общий контрольный запрос", filters, tasks, categories, meta);
  const variant = await api.getTasks(variantFilters);
  display(`Вариант ${variantNumber}`, variantFilters, variant.tasks, categories, variant.meta);

  try {
    await api.getTaskById(999);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 404) throw error;
    console.log("Задача 999:", describeError(error));
  }
} catch (error) {
  console.error(describeError(error));
  console.error("Адрес API:", baseUrl);
  process.exitCode = 1;
}
