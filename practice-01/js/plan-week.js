"use strict";

const totalTasks = 6;
const completedTasks = 0;
const dailyLimit = 1;

if (!Number.isInteger(totalTasks) || totalTasks < 0 || totalTasks > 1000) {
  console.log("Ошибка: нужно целое число задач от 0 до 1000");
} else if (!Number.isInteger(completedTasks) ||
           completedTasks < 0 || completedTasks > totalTasks) {
  console.log("Ошибка: недопустимое число выполненных задач");
} else if (!Number.isInteger(dailyLimit) || dailyLimit < 1 || dailyLimit > 1000) {
  console.log("Ошибка: дневная норма должна быть целым числом от 1 до 1000");
} else {
  let remaining = totalTasks - completedTasks;
  let calendarDays = 0;
  let workDays = 0;

  if (remaining === 0) console.log("Все задачи выполнены");
  while (remaining > 0) {
    calendarDays += 1;
    // Понедельник имеет номер 1, воскресенье - 7.
    const weekday = (calendarDays - 1) % 7 + 1;
    if (weekday > 5) {
      console.log(`День ${calendarDays}: выходной, осталось ${remaining}`);
    } else {
      const count = Math.min(dailyLimit, remaining);
      remaining -= count;
      workDays += 1;
      console.log(`День ${calendarDays}: выполнено ${count}, осталось ${remaining}`);
    }
  }
  console.log("Рабочих дней:", workDays);
  console.log("Календарных дней:", calendarDays);
}
