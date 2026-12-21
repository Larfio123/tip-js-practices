import { searchTasks } from "./task-extra.js";
import { demoTasks, variantTasks, variantNumber } from "./data.js";
import {
  getTaskStats, getTaskTitles, getPendingTasks,
  addTask, setTaskCompleted, renameTask, removeTask
} from "./task-service.js";

function show(step, tasks) {
  const { total, completed, pending, progress } = getTaskStats(tasks);
  console.log(`\n${step} [${tasks.map(task => task.id).join(", ")}]`);
  console.log(`Всего: ${total}, выполнено: ${completed}, осталось: ${pending}`);
  console.log(total ? `Прогресс: ${progress.toFixed(1)}%` : "Задач пока нет");
}

function demonstrate(title, source, operations) {
  console.log("\n" + title);
  const original = JSON.stringify(source);
  let current = source;
  console.table(current);
  console.log("Названия:", getTaskTitles(current));
  console.log("В работе:", getPendingTasks(current));
  show("До изменений", current);
  for (const [step, perform] of operations) {
    const before = JSON.stringify(current);
    const result = perform(current);
    if (result.ok) current = result.tasks;
    else {
      console.log("Отказ:", result.error);
      console.log("Текущий список сохранён:", before === JSON.stringify(current));
    }
    show(step, current);
  }
  console.table(current);
  console.log("Исходный набор сохранён:", original === JSON.stringify(source));
}

demonstrate("Общий набор", demoTasks, [
  ["Добавление 20", list => addTask(list, 20, "Добавить проверку", "high")],
  ["Выполнение 4", list => setTaskCompleted(list, 4, true)],
  ["Переименование 10", list => renameTask(list, 10, "Подготовить инструкцию запуска")],
  ["Удаление 7", list => removeTask(list, 7)],
  ["Повторное добавление 20", list => addTask(list, 20, "Повтор")]
]);

demonstrate(`Вариант ${variantNumber} - подготовка учебного релиза`, variantTasks, [
  ["Добавление 80", list => addTask(list, 80, "Выложить сборку на учебный стенд", "high")],
  ["Выполнение 11", list => setTaskCompleted(list, 11, true)],
  ["Переименование 23", list => renameTask(list, 23, "Указать версию в package.json")],
  ["Удаление 37", list => removeTask(list, 37)],
  ["Повторное добавление 80", list => addTask(list, 80, "Копия", "high")]
]);

const query = " ФУНК ";
const matches = searchTasks(demoTasks, query);
console.log("\nПоиск по названию:", JSON.stringify(query));
console.log("Найденные id:", matches.map(task => task.id));
