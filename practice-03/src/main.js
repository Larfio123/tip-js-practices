import { demoTasks, variantTasks, variantNumber } from "./data.js";
import { findTaskById, setTaskCompleted, removeTask } from "./task-service.js";
import { getVisibleTasks } from "./task-selectors.js";
import { renderTaskList, renderSummary, renderEmptyState } from "./task-view.js";

const elements = {
  list: document.querySelector("#task-list"),
  filters: document.querySelector("#task-filters"),
  priorities: document.querySelector("#priority-filters"),
  summary: document.querySelector("#task-summary"),
  empty: document.querySelector("#empty-message"),
  message: document.querySelector("#operation-message"),
  datasetLabel: document.querySelector("#dataset-label")
};

const isVariant = new URLSearchParams(location.search).get("dataset") === "variant";
const initialTasks = isVariant ? variantTasks : demoTasks;
let currentTasks = initialTasks.map(task => ({ ...task }));
let currentFilter = "all";
let currentPriority = "all";

elements.datasetLabel.textContent = isVariant
  ? `Вариант ${variantNumber} · Подготовка учебного релиза`
  : "Общий контрольный набор";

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

function restoreTaskFocus(id, action) {
  const button = elements.list.querySelector(
    `[data-task-id="${id}"] button[data-action="${action}"]`
  );
  const filter = elements.filters.querySelector(`[data-filter="${currentFilter}"]`);
  (button ?? filter)?.focus();
}

function handleTaskListClick(event) {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("button[data-action]");
  if (!button || !elements.list.contains(button)) return;
  const action = button.dataset.action;
  if (action !== "toggle" && action !== "delete") return;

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

  const result = action === "toggle"
    ? setTaskCompleted(currentTasks, id, !task.completed)
    : removeTask(currentTasks, id);
  if (!result.ok) {
    elements.message.textContent = result.error;
    return;
  }
  currentTasks = result.tasks;
  elements.message.textContent = "";
  renderApp();
  restoreTaskFocus(id, action);
}

elements.priorities.addEventListener("click", handlePriorityClick);
elements.list.addEventListener("click", handleTaskListClick);
elements.filters.addEventListener("click", handleFilterClick);
renderApp();
