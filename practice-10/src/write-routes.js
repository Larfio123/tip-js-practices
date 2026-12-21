import { ApiError } from './errors.js';
import { jsonBody } from './json-body.js';
import { requireTask } from './task-resource.js';
import { validateTaskInput } from './task-validation.js';

function missing(id) {
  return new ApiError(404, 'TASK_NOT_FOUND', 'Задача не найдена.', { id });
}

export function registerWriteRoutes(router, store) {
  function validate(body, partial = false) {
    const categoryIds = new Set(store.listCategories().map(item => item.id));
    return validateTaskInput(body, { partial, categoryIds });
  }

  router.post('/tasks', ...jsonBody, (req, res) => {
    const task = store.createTask(validate(req.body));
    res.location('/api/tasks/' + task.id).status(201).json({ data: task });
  });

  router.patch('/tasks/:id', requireTask(store), ...jsonBody, (req, res) => {
    const { id } = req.task;
    const task = store.updateTask(id, validate(req.body, true));
    // Пока читалось тело PATCH, запись мог удалить другой запрос.
    if (!task) throw missing(id);
    res.json({ data: task });
  });

  router.delete('/tasks/:id', requireTask(store), (req, res) => {
    const { id } = req.task;
    if (!store.deleteTask(id)) throw missing(id);
    res.status(204).end();
  });
}
