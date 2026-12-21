"use strict";

const totalTasks = 10;
const completedTasks = 7;
const dailyLimit = 3;

if (!Number.isInteger(totalTasks) || totalTasks < 0 || totalTasks > 1000) {
  console.log("Ошибка: нужно целое число задач от 0 до 1000");
} else if (!Number.isInteger(completedTasks) ||
           completedTasks < 0 || completedTasks > totalTasks) {
  console.log("Ошибка: недопустимое число выполненных задач");
} else if (!Number.isInteger(dailyLimit) || dailyLimit < 1 || dailyLimit > 1000) {
  console.log("Ошибка: дневная норма должна быть целым числом от 1 до 1000");
} else {
  let remaining = totalTasks - completedTasks;
  let day = 0;
  console.log("Осталось задач:", remaining);
  if (remaining === 0) console.log("Все задачи выполнены");
  while (remaining > 0) {
    day += 1;
    const count = Math.min(dailyLimit, remaining);
    remaining -= count;
    console.log(`День ${day}: выполнено ${count}, осталось ${remaining}`);
  }
  console.log("Потребуется дней:", day);
}
