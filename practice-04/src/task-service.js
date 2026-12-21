function validId(id) {
  return Number.isSafeInteger(id) && id > 0;
}

function validTitle(title) {
  return typeof title === "string" && title.trim().length > 0 && title.trim().length <= 100;
}

export function createTask(id, title, priority = "medium") {
  if (!validId(id)) return { ok: false, error: "Недопустимый id" };
  if (!validTitle(title)) return { ok: false, error: "Название должно содержать от 1 до 100 символов" };
  if (!["low", "medium", "high"].includes(priority)) {
    return { ok: false, error: "Неизвестный приоритет" };
  }
  return { ok: true, task: { id, title: title.trim(), completed: false, priority } };
}

export function findTaskById(tasks, id) {
  return tasks.find(task => task.id === id);
}

export function getPendingTasks(tasks) {
  return tasks.filter(task => task.completed === false);
}

export function getTaskTitles(tasks) {
  return tasks.map(task => task.title);
}

export function getTaskStats(tasks) {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed === true).length;
  const pending = total - completed;
  const progress = total === 0 ? 0 : completed / total * 100;
  return { total, completed, pending, progress };
}

export function addTask(tasks, id, title, priority = "medium") {
  const result = createTask(id, title, priority);
  if (!result.ok) return result;
  if (findTaskById(tasks, id)) {
    return { ok: false, error: `Задача ${id} уже есть в списке` };
  }
  return { ok: true, tasks: [...tasks, result.task] };
}

export function setTaskCompleted(tasks, id, completed) {
  if (!Array.isArray(tasks) || !tasks.every(task => validId(task?.id))) {
    return { ok: false, error: "Некорректный список задач" };
  }
  if (!validId(id)) return { ok: false, error: "Недопустимый id" };
  if (typeof completed !== "boolean") {
    return { ok: false, error: "Статус должен быть true или false" };
  }
  if (!findTaskById(tasks, id)) {
    return { ok: false, error: `Задача ${id} не найдена` };
  }
  const next = tasks.map(task =>
    task.id === id ? { ...task, completed } : task
  );
  return { ok: true, tasks: next };
}

export function renameTask(tasks, id, title) {
  if (!validId(id)) return { ok: false, error: "Недопустимый id" };
  if (!validTitle(title)) return { ok: false, error: "Название должно содержать от 1 до 100 символов" };
  if (!findTaskById(tasks, id)) return { ok: false, error: `Задача ${id} не найдена` };
  const next = tasks.map(task => task.id === id ? { ...task, title: title.trim() } : task);
  return { ok: true, tasks: next };
}

export function removeTask(tasks, id) {
  if (!validId(id)) return { ok: false, error: "Недопустимый id" };
  if (!findTaskById(tasks, id)) return { ok: false, error: `Задача ${id} не найдена` };
  return { ok: true, tasks: tasks.filter(task => task.id !== id) };
}

export function updateTask(tasks, id, title, priority) {
  if (priority === undefined) return { ok: false, error: "Укажите приоритет" };
  const validated = createTask(id, title, priority);
  if (!validated.ok) return validated;
  if (!findTaskById(tasks, id)) {
    return { ok: false, error: `Задача ${id} не найдена` };
  }
  const next = tasks.map(task =>
    task.id === id ? { ...task, title: validated.task.title, priority } : task
  );
  return { ok: true, tasks: next };
}
