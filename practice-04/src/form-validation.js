export function validateTaskDraft(draft, tasks, editingId = null) {
  const errors = {};
  const editing = editingId !== null;
  const raw = editing ? editingId : draft?.id;
  const id = !editing && typeof raw === "string" ? Number(raw) : raw;
  const title = typeof draft?.title === "string" ? draft.title.trim() : "";
  const priority = draft?.priority;

  if (!Number.isSafeInteger(id) || id <= 0) {
    errors.id = "Введите положительное безопасное целое число.";
  } else {
    const exists = tasks.some(task => task.id === id);
    if (editing && !exists) errors.id = "Задача для редактирования не найдена.";
    if (!editing && exists) errors.id = "Этот идентификатор уже занят.";
  }
  if (!title || title.length > 100) {
    errors.title = "Название должно содержать от 1 до 100 символов после обрезки пробелов.";
  }
  if (!["low", "medium", "high"].includes(priority)) {
    errors.priority = "Выберите низкий, средний или высокий приоритет.";
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { id, title, priority } };
}
