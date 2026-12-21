import { getTaskStats } from "./task-service.js";

const priorities = { low: "Низкий", medium: "Средний", high: "Высокий" };

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function actionButton(action, caption) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.action = action;
  button.append(element("span", "action-label", caption));
  return button;
}

export function createTaskElement(task) {
  const card = element("li", "task-card");
  card.dataset.taskId = String(task.id);
  card.classList.toggle("is-completed", task.completed);

  const info = element("div", "task-info");
  const heading = element("div", "task-heading");
  heading.append(
    element("span", "task-id", `id = ${task.id}`),
    element("h3", "task-title", task.title)
  );
  const status = element("span", "task-status", task.completed ? "Выполнена" : "В работе");
  const priority = element("span", "task-priority", priorities[task.priority]);
  info.append(heading, status, "Приоритет: ", priority);

  const actions = element("div", "task-actions");
  const toggle = actionButton("toggle", "Выполнена");
  toggle.setAttribute("aria-pressed", String(task.completed));
  actions.append(toggle, actionButton("edit", "Изменить"), actionButton("delete", "Удалить"));
  actions.setAttribute("role", "group");
  actions.setAttribute("aria-label", "Действия: " + task.title);
  card.append(info, actions);
  return card;
}

export function renderTaskList(listElement, tasks) {
  listElement.replaceChildren(...tasks.map(createTaskElement));
}

export function renderSummary(summaryElement, tasks, visibleCount) {
  const stats = getTaskStats(tasks);
  const fields = { ...stats, progress: stats.progress.toFixed(1) + "%", visible: visibleCount };
  for (const [key, value] of Object.entries(fields)) {
    summaryElement.querySelector(`[data-stat="${key}"]`).textContent = String(value);
  }
}

export function renderEmptyState(messageElement, total, visibleCount) {
  messageElement.hidden = visibleCount > 0;
  if (visibleCount > 0) messageElement.textContent = "";
  else if (total === 0) messageElement.textContent = "Список задач пуст.";
  else messageElement.textContent = "Нет задач по выбранному фильтру.";
}
