import { getPendingTasks } from "./task-service.js";

export function getVisibleTasks(tasks, filter = "all", priority = "all") {
  const matching = priority === "all" ? tasks : tasks.filter(task => task.priority === priority);
  if (filter === "pending") return getPendingTasks(matching);
  if (filter === "completed") return matching.filter(task => task.completed === true);
  return [...matching];
}
