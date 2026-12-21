const PRIORITY_LABELS = Object.freeze({
  low: "Низкий",
  medium: "Средний",
  high: "Высокий",
});

function element(tag, className, text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export function createTaskElement(task, category) {
  const card = element("li", "task-card");
  card.dataset.taskId = String(task.id);
  card.classList.toggle("is-completed", task.completed);
  const meta = element("div", "task-meta");
  meta.append(
    element("span", "task-status", task.completed ? "Выполнена" : "В работе"),
    element("span", "task-priority", "Приоритет: " + PRIORITY_LABELS[task.priority]),
    element("span", "task-category", category?.name ?? "Без категории"),
  );
  const actions = element("div", "task-actions");
  for (const [action, label] of [
    ["toggle", task.completed ? "Вернуть в работу" : "Выполнить"],
    ["edit", "Изменить"], ["delete", "Удалить"],
  ]) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.action = action;
    button.append(element("span", "action-label", label));
    actions.append(button);
  }
  card.append(element("h3", "task-title", task.title), meta, actions);
  return card;
}

export function renderTaskList(list, tasks, categories) {
  const byId = new Map(categories.map(item => [item.id, item]));
  list.replaceChildren(...tasks.map(task => createTaskElement(task, byId.get(task.categoryId))));
}
