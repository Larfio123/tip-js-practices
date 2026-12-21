"use strict";

const totalTasks = 10;
const completedTasks = 7;

if (!Number.isInteger(totalTasks) || totalTasks < 0 || totalTasks > 1000) {
  console.log("Ошибка: нужно целое число задач от 0 до 1000");
} else if (!Number.isInteger(completedTasks) ||
           completedTasks < 0 || completedTasks > totalTasks) {
  console.log(`Ошибка: число выполненных задач должно быть целым от 0 до ${totalTasks}`);
} else if (totalTasks === 0) {
  console.log("Задач пока нет");
} else {
  const remaining = totalTasks - completedTasks;
  const percent = completedTasks / totalTasks * 100;
  let status = "В работе";
  if (completedTasks === 0) status = "Не начато";
  if (remaining === 0) status = "Завершено";

  console.log("Всего задач:", totalTasks);
  console.log("Выполнено:", completedTasks);
  console.log("Осталось:", remaining);
  console.log("Прогресс:", percent.toFixed(1) + "%");
  console.log("Статус:", status);
}
