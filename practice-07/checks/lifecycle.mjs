import test from 'node:test';
import assert from 'node:assert/strict';
import { tasks, categories } from '../src/data.js';
import { createInitialFilters } from '../src/variant.js';
import { addTask, updateTask, removeTask, selectTasks, toggleTask, validateTaskDraft } from '../src/domain/task-service.js';

test('Вариант 7: создание, завершение, правка и удаление задачи', () => {
  const draft = { title: '  ПРОВЕРИТЬ компоненты  ', categoryId: '2', priority: 'high' };
  const { valid, value } = validateTaskDraft(draft, categories);
  assert.equal(valid, true);
  const ids = list => selectTasks(list, createInitialFilters()).map(task => task.id);
  const added = addTask(tasks, value, 35);
  assert.deepEqual(ids(added), [7, 16, 35]);
  const done = toggleTask(added, 35);
  const edited = updateTask(done, 35, { ...value, title: 'Сдать проект' });
  assert.equal(edited.at(-1).completed, true);
  assert.deepEqual(ids(edited), [7, 16]);
  assert.equal(added.at(-1).title, 'ПРОВЕРИТЬ компоненты');
  assert.equal(added.at(-1).completed, false);
  assert.deepEqual(removeTask(edited, 35), tasks);
});
