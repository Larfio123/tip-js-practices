import { demoTasks, variantTasks, variantNumber } from "./data.js";
import {
  addTask,
  findTaskById,
  removeTask,
  setTaskCompleted,
  updateTask,
} from "./task-service.js";
import { getVisibleTasks } from "./task-selectors.js";
import { renderEmptyState, renderSummary, renderTaskList } from "./task-view.js";
import { validateTaskDraft } from "./form-validation.js";
import { loadTasks, removeSavedTasks, saveTasks } from "./task-storage.js";

const elements = {
  list: document.querySelector("#task-list"),
  filters: document.querySelector("#task-filters"),
  priorities: document.querySelector("#priority-filters"),
  summary: document.querySelector("#task-summary"),
  empty: document.querySelector("#empty-message"),
  message: document.querySelector("#operation-message"),
  datasetLabel: document.querySelector("#dataset-label"),
  storageStatus: document.querySelector("#storage-status"),
  form: document.querySelector("#task-form"),
  formHeading: document.querySelector("#form-heading"),
  formMode: document.querySelector("#form-mode"),
  formMessage: document.querySelector("#form-message"),
  idInput: document.querySelector("#task-id"),
  titleInput: document.querySelector("#task-title"),
  priorityInput: document.querySelector("#task-priority"),
  submitButton: document.querySelector("#form-submit"),
  cancelButton: document.querySelector("#cancel-edit"),
  clearDraft: document.querySelector("#clear-draft"),
  resetButton: document.querySelector("#reset-data"),
};

const params = new URLSearchParams(window.location.search);
const isVariant = params.get("dataset") === "variant";
const isCheckRun = params.get("mode") === "check";
const initialTasks = isVariant ? variantTasks : demoTasks;
const datasetName = isVariant ? "variant" : "demo";
const storageKey = isCheckRun
  ? `tip-js-practice-04:checks:${datasetName}`
  : `tip-js-practice-04:${datasetName}`;

// Получение самого объекта localStorage тоже может вызвать исключение.
let storage;
try {
  storage = window.localStorage;
} catch {
  storage = null;
}
const loaded = loadTasks(storage, storageKey, initialTasks);
const draftKey = storageKey + ":draft";
let currentPriority = "all";
let currentTasks = loaded.tasks;
let currentFilter = "all";
let editingId = null;

elements.datasetLabel.textContent = isVariant
  ? `Индивидуальный вариант: ${variantNumber ?? "не указан"}`
  : "Общий контрольный набор";

if (loaded.source === "storage") {
  elements.storageStatus.textContent = "Данные восстановлены из localStorage.";
} else if (loaded.ok) {
  elements.storageStatus.textContent = "Используется исходный набор. Сохранённых данных пока нет.";
} else {
  elements.storageStatus.textContent = loaded.error;
  elements.storageStatus.classList.add("is-warning");
}

function renderApp() {
  const visible = getVisibleTasks(currentTasks, currentFilter, currentPriority);
  renderTaskList(elements.list, visible);
  renderSummary(elements.summary, currentTasks, visible.length);
  renderEmptyState(elements.empty, currentTasks.length, visible.length);
  markActive(elements.filters, "filter", currentFilter);
  markActive(elements.priorities, "priority", currentPriority);
}

function markActive(group, key, value) {
  for (const button of group.querySelectorAll("button")) {
    const active = button.dataset[key] === value;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  }
}

function handleFilterClick(event) {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("button[data-filter]");
  if (!button || !elements.filters.contains(button)) return;
  const filter = button.dataset.filter;
  if (!["all", "pending", "completed"].includes(filter)) return;
  currentFilter = filter;
  elements.message.textContent = "";
  renderApp();
}

function handlePriorityClick(event) {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("button[data-priority]");
  if (!button || !elements.priorities.contains(button)) return;
  const priority = button.dataset.priority;
  if (!["all", "low", "medium", "high"].includes(priority)) return;
  currentPriority = priority;
  elements.message.textContent = "";
  renderApp();
}

function clearFieldError(name) {
  const input = elements.form.elements.namedItem(name);
  const message = elements.form.querySelector(`[data-error-for="${name}"]`);
  if (input instanceof HTMLInputElement || input instanceof HTMLSelectElement) {
    input.setCustomValidity("");
    input.removeAttribute("aria-invalid");
  }
  if (message) message.textContent = "";
}

function clearFormErrors() {
  for (const name of ["id", "title", "priority"]) clearFieldError(name);
  elements.formMessage.textContent = "";
}

function showFormErrors(errors) {
  clearFormErrors();
  for (const [name, text] of Object.entries(errors)) {
    const input = elements.form.elements.namedItem(name);
    const message = elements.form.querySelector(`[data-error-for="${name}"]`);
    if (input instanceof HTMLInputElement || input instanceof HTMLSelectElement) {
      input.setCustomValidity(text);
      input.setAttribute("aria-invalid", "true");
    }
    if (message) message.textContent = text;
  }
  elements.form.reportValidity();
}

function setFormMode(id = null) {
  const task = id === null ? null : findTaskById(currentTasks, id);
  if (id !== null && !task) {
    elements.message.textContent = "Задача для редактирования не найдена.";
    return;
  }
  editingId = id;
  elements.form.reset();
  clearFormErrors();
  elements.idInput.disabled = Boolean(task);
  elements.cancelButton.hidden = !task;
  elements.clearDraft.hidden = Boolean(task);
  elements.formHeading.textContent = task ? "Редактирование задачи" : "Добавление задачи";
  elements.submitButton.textContent = task ? "Сохранить изменения" : "Добавить задачу";
  elements.formMode.textContent = task ? `Задача № ${id}. Статус сохранится.` : "Укажите номер, название и приоритет.";
  if (task) {
    elements.idInput.value = task.id;
    elements.titleInput.value = task.title;
    elements.priorityInput.value = task.priority;
    elements.titleInput.focus();
  } else {
    elements.idInput.focus();
  }
}

function readForm() {
  const data = new FormData(elements.form);
  return { id: data.get("id"), title: data.get("title"), priority: data.get("priority") };
}

function storeDraft(draft) {
  if (editingId !== null || isCheckRun) return;
  try {
    if (draft && (draft.id || draft.title || draft.priority !== "medium")) {
      storage.setItem(draftKey, JSON.stringify(draft));
    } else {
      storage.removeItem(draftKey);
    }
    elements.formMessage.textContent = "";
  } catch {
    elements.formMessage.textContent = "Хранилище черновика недоступно.";
  }
}

function restoreDraft() {
  if (isCheckRun || !storage || editingId !== null) return;
  try {
    const raw = storage.getItem(draftKey);
    if (raw === null) return;
    const draft = JSON.parse(raw);
    if (typeof draft?.id !== "string" || typeof draft.title !== "string" ||
        draft.title.length > 100 || !["low", "medium", "high"].includes(draft.priority)) {
      throw new Error("Неверные поля");
    }
    elements.idInput.value = draft.id;
    elements.titleInput.value = draft.title;
    elements.priorityInput.value = draft.priority;
    elements.formMessage.textContent = "Восстановлен черновик. Задача ещё не добавлена.";
  } catch {
    elements.formMessage.textContent = "Черновик не удалось прочитать. Можно очистить его и начать заново.";
  }
}

function persistCurrentTasks(successMessage) {
  const saved = saveTasks(storage, storageKey, currentTasks);
  elements.storageStatus.classList.toggle("is-warning", !saved.ok);
  elements.storageStatus.textContent = saved.ok
    ? "Изменения сохранены в localStorage."
    : saved.error;
  elements.message.textContent = saved.ok ? successMessage : `${successMessage} ${saved.error}`;
  renderApp();
  return saved;
}

// Готовая вспомогательная функция из логики ПР3. После полной перерисовки
// возвращает фокус на действие той же задачи либо на активный фильтр.
function restoreTaskFocus(id, action) {
  const actionButton = elements.list.querySelector(
    `[data-task-id="${id}"] button[data-action="${action}"]`,
  );
  const filterButton = elements.filters.querySelector(`[data-filter="${currentFilter}"]`);
  (actionButton ?? filterButton)?.focus();
}

function handleFormSubmit(event) {
  event.preventDefault();
  const draft = readForm();
  const checked = validateTaskDraft(draft, currentTasks, editingId);
  if (!checked.ok) {
    showFormErrors(checked.errors);
    return;
  }
  const { id, title, priority } = checked.value;
  const creating = editingId === null;
  const result = creating
    ? addTask(currentTasks, id, title, priority)
    : updateTask(currentTasks, id, title, priority);
  if (!result.ok) {
    elements.formMessage.textContent = result.error;
    return;
  }
  currentTasks = result.tasks;
  setFormMode();
  persistCurrentTasks(creating ? "Задача добавлена." : "Изменения внесены.");
  if (creating) storeDraft(null);
  else restoreDraft();
}

function handleTaskListClick(event) {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("button[data-action]");
  if (!button || !elements.list.contains(button)) return;
  const action = button.dataset.action;
  if (!["toggle", "edit", "delete"].includes(action)) return;

  const card = button.closest("li[data-task-id]");
  const id = Number(card?.dataset.taskId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    elements.message.textContent = "Некорректный id";
    return;
  }
  const task = findTaskById(currentTasks, id);
  if (!task) {
    elements.message.textContent = `Задача ${id} не найдена`;
    return;
  }

  if (action === "edit") {
    elements.message.textContent = "";
    setFormMode(id);
    return;
  }
  const result = action === "toggle"
    ? setTaskCompleted(currentTasks, id, !task.completed)
    : removeTask(currentTasks, id);
  if (!result.ok) {
    elements.message.textContent = result.error;
    return;
  }
  currentTasks = result.tasks;
  if (action === "delete" && id === editingId) {
    setFormMode();
    restoreDraft();
  }
  persistCurrentTasks(action === "delete" ? "Задача удалена." : "Статус изменён.");
  restoreTaskFocus(id, action);
}

function handleResetClick() {
  const removed = removeSavedTasks(storage, storageKey);
  if (!removed.ok) {
    elements.storageStatus.classList.add("is-warning");
    elements.storageStatus.textContent = removed.error;
    return;
  }
  currentTasks = initialTasks.map(task => ({ ...task }));
  currentFilter = "all";
  currentPriority = "all";
  setFormMode();
  restoreDraft();
  elements.storageStatus.classList.remove("is-warning");
  elements.storageStatus.textContent = "Восстановлен исходный набор. Сохранённый список удалён.";
  elements.message.textContent = "";
  renderApp();
}

elements.form.addEventListener("submit", handleFormSubmit);
elements.form.addEventListener("input", event => {
  clearFieldError(event.target.name);
  if (editingId === null) storeDraft(readForm());
});
elements.list.addEventListener("click", handleTaskListClick);
elements.filters.addEventListener("click", handleFilterClick);
elements.priorities.addEventListener("click", handlePriorityClick);
elements.cancelButton.addEventListener("click", () => {
  setFormMode();
  restoreDraft();
});
elements.clearDraft.addEventListener("click", () => {
  setFormMode();
  storeDraft(null);
});
elements.resetButton.addEventListener("click", handleResetClick);

setFormMode();
restoreDraft();
renderApp();
