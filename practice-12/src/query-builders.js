export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

// В LIKE/ILIKE символы %, _ и \ имеют специальный смысл. API ПР10 выполнял
// буквальный поиск подстроки, поэтому перед добавлением % их нужно экранировать.
export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

const columns = {
  title: 'title',
  completed: 'completed',
  priority: 'priority',
  categoryId: 'category_id',
};

export function buildListTasksQuery(filters = {}) {
  const values = [];
  const conditions = [];
  for (const key of ['completed', 'priority', 'categoryId']) {
    if (filters[key] == null) continue;
    values.push(filters[key]);
    conditions.push(`${columns[key]} = $${values.length}`);
  }
  if (filters.q) {
    values.push(`%${escapeLikePattern(filters.q)}%`);
    conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`);
  }
  const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
  return { text: `SELECT ${taskColumns} FROM public.tasks${where} ORDER BY id`, values };
}

export function buildUpdateTaskQuery(id, changes) {
  const keys = Object.keys(changes);
  if (!keys.length) throw new TypeError('Нет полей для изменения.');
  if (keys.some(key => !Object.hasOwn(columns, key))) {
    throw new TypeError('Неизвестное поле задачи.');
  }
  const values = [];
  const assignments = [];
  for (const [key, column] of Object.entries(columns)) {
    if (!Object.hasOwn(changes, key)) continue;
    values.push(changes[key]);
    assignments.push(`${column} = $${values.length}`);
  }
  values.push(id);
  return {
    text: `UPDATE public.tasks SET ${assignments.join(', ')} WHERE id = $${values.length} RETURNING ${taskColumns}`,
    values,
  };
}
