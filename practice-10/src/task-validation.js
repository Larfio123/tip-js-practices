import { ApiError } from './errors.js';

const required = ['title', 'priority', 'categoryId'];

export function validateTaskInput(value, { partial = false, categoryIds } = {}) {
  const details = Object.create(null);
  const result = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Нужен объект задачи.', { body: 'Ожидался JSON-объект.' });
  }

  const keys = Object.keys(value);
  if (partial && keys.length === 0) details.body = 'Передайте хотя бы одно изменение.';
  for (const key of keys) {
    if (!required.includes(key) && !(partial && key === 'completed')) {
      details[key] = 'Поле недоступно для записи.';
    }
  }

  if (!partial || Object.hasOwn(value, 'title')) {
    const title = typeof value.title === 'string' ? value.title.trim() : '';
    if (!title || title.length > 100) details.title = 'Введите название от 1 до 100 символов.';
    else result.title = title;
  }
  if (!partial || Object.hasOwn(value, 'priority')) {
    if (!['low', 'medium', 'high'].includes(value.priority)) details.priority = 'Неизвестный приоритет.';
    else result.priority = value.priority;
  }
  if (!partial || Object.hasOwn(value, 'categoryId')) {
    const id = value.categoryId;
    if (!Number.isSafeInteger(id) || id < 1 || !categoryIds.has(id)) {
      details.categoryId = 'Укажите существующую категорию.';
    } else result.categoryId = id;
  }
  if (partial && Object.hasOwn(value, 'completed')) {
    if (typeof value.completed !== 'boolean') details.completed = 'Требуется логическое значение.';
    else result.completed = value.completed;
  }

  if (Object.keys(details).length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Данные не прошли проверку.', details);
  }
  return result;
}
