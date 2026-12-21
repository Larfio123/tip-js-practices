import assert from "node:assert/strict";
import { demoTasks, variantTasks } from "./src/data.js";
import { addTask, removeTask, setTaskCompleted, renameTask,
  getPendingTasks, getTaskStats } from "./src/task-service.js";
import { searchTasks } from "./src/task-extra.js";

const ids = tasks => tasks.map(task => task.id);
const initial = structuredClone({ demoTasks, variantTasks });
const removed = removeTask(demoTasks, 4);
const restored = addTask(removed.tasks, 4, "Новая запись", "low");
assert.deepEqual(ids(restored.tasks), [1, 7, 10, 4]);
assert.equal(restored.tasks.at(-1).title, "Новая запись");
assert.deepEqual(ids(removed.tasks), [1, 7, 10]);
console.log("OK 1. После удаления и добавления:", ids(restored.tasks));

const first = setTaskCompleted(variantTasks, 11, false);
const second = setTaskCompleted(first.tasks, 64, false);
const counts = [variantTasks, first.tasks, second.tasks].map(list => getTaskStats(list).completed);
assert.deepEqual(counts, [6, 5, 4]);
assert.deepEqual(ids(getPendingTasks(second.tasks)), [11, 64]);
console.log("OK 2. Выполнено по этапам:", counts, "В работе:", ids(getPendingTasks(second.tasks)));

const locked = Object.freeze(demoTasks.map(task => Object.freeze({ ...task })));
const copy = setTaskCompleted(locked, 4, false);
assert.notEqual(copy.tasks, locked);
assert.notEqual(copy.tasks[1], locked[1]);
assert.deepEqual(copy.tasks, locked);
console.log("OK 3. Повтор статуса: новые массив и запись, значения совпали");

const renamed = renameTask(locked, 10, "  Оформить README  ");
assert.notEqual(renamed.tasks, locked);
assert.notEqual(renamed.tasks[3], locked[3]);
assert.deepEqual(renamed.tasks, locked);
console.log("OK 4. После trim название совпало, создана новая запись:", renamed.tasks[3].title);

let tasks = variantTasks;
function verify(result, expectedIds, completed) {
  assert.equal(result.ok, true);
  assert.notEqual(result.tasks, tasks);
  assert.deepEqual(ids(result.tasks), expectedIds);
  assert.equal(getTaskStats(result.tasks).completed, completed);
  tasks = result.tasks;
}
const seven = [11, 23, 37, 41, 58, 64, 80];
verify(addTask(tasks, 80, "Выложить сборку на учебный стенд", "high"), seven, 6);
assert.equal(tasks.at(-1).priority, "high");
const original = tasks[0];
verify(setTaskCompleted(tasks, 11, true), seven, 6);
assert.notEqual(tasks[0], original);
assert.deepEqual(tasks[0], original);
const oldTask = tasks[1];
verify(renameTask(tasks, 23, "Указать версию в package.json"), seven, 6);
assert.deepEqual(tasks[1], { ...oldTask, title: "Указать версию в package.json" });
verify(removeTask(tasks, 37), [11, 23, 41, 58, 64, 80], 5);
const before = structuredClone(tasks);
const duplicate = addTask(tasks, 80, "Копия", "high");
assert.equal(duplicate.ok, false);
assert.deepEqual(tasks, before);
assert.deepEqual(ids(getPendingTasks(tasks)), [80]);
console.log("OK 5. Вариант 7:", ids(tasks), "Отказ:", duplicate.error);

for (const [source, query, expected] of [
  [locked, "модель", [4]],
  [locked, "МеТоДы", [7]],
  [locked, " ФУНК ", [1]],
  [locked, "несуществующий фрагмент", []],
  [locked, "", [1, 4, 7, 10]],
  [locked, "   ", [1, 4, 7, 10]],
  [[], "задача", []],
  [variantTasks, "релиз", [11, 64]]
]) {
  const found = searchTasks(source, query);
  assert.notEqual(found, source);
  assert.deepEqual(ids(found), expected);
  console.log("OK. Поиск:", JSON.stringify(query), "id:", ids(found));
}
assert.deepEqual({ demoTasks, variantTasks }, initial);
console.log("Оба исходных набора сохранены.");
