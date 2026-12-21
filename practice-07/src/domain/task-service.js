export const priorities = { low: 'Низкий', medium: 'Средний', high: 'Высокий' };

export function validateTaskDraft(draft, categories) {
  const title = typeof draft?.title === 'string' ? draft.title.trim() : '';
  const priority = draft?.priority;
  const raw = draft?.categoryId;
  const categoryId = typeof raw === 'string' ? Number(raw) : raw;
  const errors = {};
  if (!title) errors.title = 'Введите название задачи.';
  else if (title.length > 100) errors.title = 'Сократите название до 100 символов.';
  if (!Object.hasOwn(priorities, priority)) errors.priority = 'Выберите приоритет.';
  if (!categories.some(category => category.id === categoryId)) {
    errors.categoryId = 'Выберите категорию из списка.';
  }
  return { valid: !Object.keys(errors).length, value: { title, priority, categoryId }, errors };
}

export function selectTasks(tasks, filters) {
  const query = filters.q.trim().toLowerCase();
  return tasks.filter(task =>
    task.title.toLowerCase().includes(query) &&
    (!filters.completed || task.completed === (filters.completed === 'true')) &&
    (!filters.priority || task.priority === filters.priority) &&
    (!filters.categoryId || task.categoryId === Number(filters.categoryId))
  );
}

export function getTaskStats(tasks) {
  const completed = tasks.filter(task => task.completed).length;
  return { total: tasks.length, completed, active: tasks.length - completed };
}

export function addTask(tasks, value, id) {
  if (!Number.isSafeInteger(id) || id < 1 || tasks.some(task => task.id === id)) {
    throw new RangeError('Требуется свободный положительный целый id.');
  }
  return [...tasks, { ...value, id, completed: false }];
}

export function updateTask(tasks, id, { title, priority, categoryId }) {
  return tasks.map(task => task.id === id ? { ...task, title, priority, categoryId } : task);
}

export function toggleTask(tasks, id) {
  return tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task);
}

export function removeTask(tasks, id) {
  return tasks.filter(task => task.id !== id);
}
