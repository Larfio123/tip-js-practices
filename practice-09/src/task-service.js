export function selectTasks(tasks, filters) {
  const { completed, priority, categoryId, q } = filters;
  const query = q.toLocaleLowerCase('ru-RU');
  return tasks.filter(task =>
    (completed === null || task.completed === completed) &&
    (priority === null || task.priority === priority) &&
    (categoryId === null || task.categoryId === categoryId) &&
    task.title.toLocaleLowerCase('ru-RU').includes(query)
  );
}

export function findTask(tasks, id) {
  return tasks.find(task => task.id === id) ?? null;
}
