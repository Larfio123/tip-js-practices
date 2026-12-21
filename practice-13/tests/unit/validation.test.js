import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/errors.js';
import { validateTaskInput } from '../../src/task-validation.js';
import { parseFilters, parsePositiveId } from '../../src/validation.js';

const categories = new Set([1, 2, 3]);

test('parsePositiveId принимает диапазон integer PostgreSQL', () => {
  assert.equal(parsePositiveId('1'), 1);
  assert.equal(parsePositiveId('2147483647'), 2147483647);
});

test('parsePositiveId отклоняет неоднозначные и недопустимые значения', () => {
  for (const value of ['0', '-1', '+1', '01', '1.0', ' 1', '2147483648', 'abc']) {
    assert.equal(parsePositiveId(value), null, value);
  }
});

test('parseFilters разбирает полный набор фильтров', () => {
  const params = new URLSearchParams({
    completed: 'false',
    priority: 'high',
    categoryId: '2',
    q: '  ПРОВЕР  ',
  });
  assert.deepEqual(parseFilters(params), {
    completed: false,
    priority: 'high',
    categoryId: 2,
    q: 'ПРОВЕР',
  });
});

test('parseFilters возвращает нейтральные значения без query', () => {
  assert.deepEqual(parseFilters(new URLSearchParams()), {
    completed: null,
    priority: null,
    categoryId: null,
    q: '',
  });
});

test('parseFilters отклоняет неизвестный и повторённый параметр', () => {
  assert.throws(
    () => parseFilters(new URLSearchParams('page=1')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
  assert.throws(
    () => parseFilters(new URLSearchParams('q=a&q=b')),
    (error) => error instanceof ApiError && error.code === 'INVALID_QUERY',
  );
});

test('validateTaskInput нормализует POST без изменения исходного объекта', () => {
  const source = { title: '  Новая задача  ', priority: 'medium', categoryId: 2 };
  const result = validateTaskInput(source, { categoryIds: categories });
  assert.deepEqual(result, { title: 'Новая задача', priority: 'medium', categoryId: 2 });
  assert.equal(source.title, '  Новая задача  ');
  assert.notEqual(result, source);
});

test('validateTaskInput сохраняет false при частичном обновлении', () => {
  assert.deepEqual(
    validateTaskInput({ completed: false }, { partial: true, categoryIds: categories }),
    { completed: false },
  );
});

function invalid(input, partial, fields) {
  assert.throws(
    () => validateTaskInput(input, { partial, categoryIds: categories }),
    (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 400);
      assert.equal(error.code, 'VALIDATION_ERROR');
      assert.deepEqual(Object.keys(error.details ?? {}).sort(), [...fields].sort());
      return true;
    },
    JSON.stringify(input),
  );
}
test('validateTaskInput отклоняет не-объект, массив и null', () => {
  for (const value of [null, [], 'текст', 12]) {
    invalid(value, false, []);
  }
});
test('validateTaskInput сообщает обязательные и неизвестные поля POST', () => {
  invalid({}, false, ['title', 'priority', 'categoryId']);
  invalid({ title: 'Задача', priority: 'low', categoryId: 1, extra: 1, completed: false }, false, [
    'extra',
    'completed',
  ]);
});
test('validateTaskInput отклоняет пустой PATCH и несуществующую категорию', () => {
  invalid({}, true, ['body']);
  invalid({ categoryId: 999 }, true, ['categoryId']);
});
test('validateTaskInput проверяет границы title, priority и тип completed', () => {
  for (const [field, values] of Object.entries({
    title: ['   ', 'я'.repeat(101), 1],
    priority: ['urgent', 0],
    completed: ['false', 1, null],
    categoryId: [0, -1, '1', 1.5, 2147483648],
  })) {
    for (const value of values) {
      invalid({ [field]: value }, true, [field]);
    }
  }
  for (const title of ['я', 'я'.repeat(100)]) {
    for (const priority of ['low', 'medium', 'high']) {
      const task = { title, priority, categoryId: 2147483647, completed: true };
      assert.deepEqual(
        validateTaskInput(task, { partial: true, categoryIds: new Set([2147483647]) }),
        task,
      );
    }
  }
});
