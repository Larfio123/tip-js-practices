import { ApiError } from './errors.js';

export function parsePositiveId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

function invalid(message) {
  throw new ApiError(400, 'INVALID_QUERY', message);
}

export function parseFilters(searchParams) {
  const filters = { completed: null, priority: null, categoryId: null, q: '' };
  const seen = new Set();

  for (const [key, raw] of searchParams) {
    if (!Object.hasOwn(filters, key)) invalid('Неизвестный параметр фильтра.');
    if (seen.has(key)) invalid('Параметр ' + key + ' указан повторно.');
    seen.add(key);

    switch (key) {
      case 'completed':
        if (raw !== 'true' && raw !== 'false') invalid('Для completed укажите true или false.');
        filters.completed = raw === 'true';
        break;
      case 'priority':
        if (!['low', 'medium', 'high'].includes(raw)) invalid('Неизвестный приоритет.');
        filters.priority = raw;
        break;
      case 'categoryId':
        filters.categoryId = parsePositiveId(raw);
        if (filters.categoryId === null) invalid('Некорректный идентификатор категории.');
        break;
      case 'q':
        filters.q = raw.trim();
        if (filters.q.length > 100) invalid('Строка поиска длиннее 100 символов.');
        break;
    }
  }
  return filters;
}
