import { ApiError } from "./api-client.js";
import { validateTaskDraft } from "./form-validation.js";

export function messageForError(error) {
  if (!(error instanceof ApiError)) return "Не удалось выполнить операцию.";
  if (error.kind === "timeout") return "Сервер не ответил вовремя. Попробуйте ещё раз.";
  if (error.kind === "network") return "Нет соединения с учебным API. Проверьте, запущен ли npm start.";
  if (error.kind === "invalid-response") return "Сервер вернул ответ неожиданного формата.";
  if (error.kind === "http" && error.status === 404) return "Запись уже отсутствует на сервере. Обновите список.";
  if (error.kind === "http") return error.message || `Сервер вернул ошибку ${error.status}.`;
  return "Не удалось выполнить операцию.";
}

export function createAppController({ api, view, validateDraft = validateTaskDraft } = {}) {
  if (typeof api?.loadInitialData !== "function" || typeof view?.setListState !== "function"
      || typeof validateDraft !== "function") throw new TypeError("Проверьте зависимости контроллера.");

  let tasks = [];
  let categories = null;
  let filters = {};
  let editingId = null;
  let active;
  let version = 0;
  let pending = false;
  let destroyed = false;

  async function refresh() {
    if (destroyed) return;
    const current = ++version;
    active?.abort();
    active = new AbortController();
    const options = { signal: active.signal };
    view.setListState("loading");
    try {
      const result = categories === null
        ? await api.loadInitialData(filters, options)
        : await api.getTasks(filters, options);
      // Даже если транспорт проигнорировал отмену, отображаем только свежие данные.
      if (current !== version) return;
      if (categories === null) {
        categories = result.categories;
        view.setCategories(categories);
      }
      tasks = result.tasks;
      view.setTasks(tasks, categories);
      if (pending) view.setMutationPending(true);
      view.setTotal(result.meta.total);
      view.setListState(tasks.length ? "ready" : "empty");
    } catch (error) {
      if (current !== version || error.kind === "aborted") return;
      tasks = [];
      view.setTasks([], categories ?? []);
      view.setTotal("-");
      view.setListState("error", messageForError(error));
    }
  }

  function applyFilters(next = {}) {
    filters = { ...next };
    return refresh();
  }

  function cancelEdit() {
    editingId = null;
    view.showFormErrors({});
    view.setFormTask(null);
  }

  function beginEdit(id) {
    const task = tasks.find(item => item.id === id);
    if (!task || pending) return;
    editingId = id;
    view.showFormErrors({});
    view.setFormTask(task);
  }

  async function mutate(operation, message, clearForm = false) {
    if (pending || destroyed) return;
    pending = true;
    view.setMutationPending(true);
    try {
      await operation();
      if (destroyed) return;
      if (clearForm) cancelEdit();
      view.notify(message, "success");
      await refresh();
    } catch (error) {
      if (!destroyed && error.kind !== "aborted") view.notify(messageForError(error), "error");
    } finally {
      pending = false;
      if (!destroyed) view.setMutationPending(false);
    }
  }

  async function submit(draft) {
    if (pending || destroyed) return;
    const { valid, value, errors } = validateDraft(draft, categories ?? []);
    view.showFormErrors(errors);
    if (!valid) return;
    return editingId === null
      ? mutate(() => api.createTask(value), "Задача добавлена.", true)
      : mutate(() => api.updateTask(editingId, value), "Изменения сохранены.", true);
  }

  function toggleTask(id) {
    const task = tasks.find(item => item.id === id);
    if (task) return mutate(() => api.setTaskCompleted(id, !task.completed), "Статус изменён.");
  }

  function deleteTask(id) {
    return mutate(() => api.deleteTask(id), "Задача удалена.", editingId === id);
  }

  function resetData() {
    return mutate(() => api.resetDemoData(), "Учебные данные восстановлены.", true);
  }

  function destroy() {
    destroyed = true;
    version++;
    active?.abort();
  }

  return { start: applyFilters, applyFilters, refresh, submit, beginEdit, cancelEdit,
    toggleTask, deleteTask, resetData, destroy };
}
