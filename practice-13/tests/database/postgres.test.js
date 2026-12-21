import assert from 'node:assert/strict';
import { createApp } from '../../src/app.js';
import { request, startServer } from '../support/http.js';
import test from 'node:test';
import { createPool } from '../../src/db.js';
import { createPostgresStore } from '../../src/store.js';

test('CRUD работает на отдельной учебной базе PostgreSQL', async () => {
  const connectionString = process.env.DATABASE_URL?.trim();
  assert.ok(connectionString, 'Для test:db требуется локальный DATABASE_URL.');

  const pool = createPool(connectionString);
  const store = createPostgresStore(pool);
  try {
    assert.equal(await store.ping(), true);
    await store.reset();
    assert.equal((await store.listTasks()).length, 12);

    const created = await store.createTask({
      title: 'Проверка качества',
      priority: 'high',
      categoryId: 2,
    });
    assert.ok(created.id > 34);
    assert.deepEqual(await store.getTask(created.id), created);

    const updated = await store.updateTask(created.id, { completed: true });
    assert.equal(updated.completed, true);
    assert.equal(await store.deleteTask(created.id), true);
    assert.equal(await store.getTask(created.id), null);
  } finally {
    try {
      await store.reset();
    } finally {
      await pool.end();
    }
  }
});

test('POST /api/tasks: HTTP 201 и строка в PostgreSQL', async () => {
  const pool = createPool(process.env.DATABASE_URL);
  const store = createPostgresStore(pool);
  let server;
  try {
    await store.reset();
    server = await startServer(createApp({ store }));
    const task = { title: 'Проверка КР5', priority: 'high', categoryId: 2 };
    const { response, body } = await request(server.origin, '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(task),
    });
    assert.equal(response.status, 201);
    const id = body.data.id;
    assert.ok(Number.isInteger(id) && id > 34);
    const { rows } = await pool.query(
      'SELECT id, title, priority, completed, category_id AS "categoryId" FROM public.tasks WHERE id = $1',
      [id],
    );
    assert.deepEqual(rows, [{ ...task, id, completed: false }]);
    assert.deepEqual(rows[0], body.data);
  } finally {
    try {
      await server?.close();
      await store.reset();
    } finally {
      await pool.end();
    }
  }
});
