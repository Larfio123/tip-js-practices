export const STORAGE_VERSION = 1;

export function isValidTaskList(value) {
  if (!Array.isArray(value)) return false;
  const ids = new Set();
  for (const task of value) {
    if (!task || typeof task !== "object" || Array.isArray(task)) return false;
    const { id, title, completed, priority } = task;
    if (!Number.isSafeInteger(id) || id < 1 || ids.has(id)) return false;
    if (typeof title !== "string" || title !== title.trim() || !title || title.length > 100) return false;
    if (typeof completed !== "boolean" || !["low", "medium", "high"].includes(priority)) return false;
    ids.add(id);
  }
  return true;
}

export function loadTasks(storage, key, fallbackTasks) {
  const initial = fallbackTasks.map(task => ({ ...task }));
  try {
    const raw = storage.getItem(key);
    if (raw === null) return { ok: true, source: "initial", tasks: initial };
    const data = JSON.parse(raw);
    if (data?.version !== STORAGE_VERSION || !isValidTaskList(data.tasks)) {
      throw new Error("Неверная версия или структура списка");
    }
    return { ok: true, source: "storage", tasks: data.tasks };
  } catch {
    return { ok: false, source: "fallback", tasks: initial,
      error: "Не удалось прочитать сохранённые задачи. Загружен исходный набор." };
  }
}

export function saveTasks(storage, key, tasks) {
  if (!isValidTaskList(tasks)) return { ok: false, error: "Список задач содержит ошибки." };
  try {
    const json = JSON.stringify({ version: STORAGE_VERSION, tasks });
    storage.setItem(key, json);
    return { ok: true };
  } catch {
    return { ok: false, error: "Не удалось сохранить данные. Изменения доступны до перезагрузки." };
  }
}

export function removeSavedTasks(storage, key) {
  try {
    storage.removeItem(key);
    return { ok: true };
  } catch {
    return { ok: false, error: "Не удалось удалить сохранённые задачи." };
  }
}
