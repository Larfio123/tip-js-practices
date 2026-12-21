export function searchTasks(tasks, query) {
  const fragment = query.trim().toLowerCase();
  return tasks.filter(task => task.title.toLowerCase().includes(fragment));
}
