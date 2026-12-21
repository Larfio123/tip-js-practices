import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

async function withApi(options, run) {
  const running = await startServer(createApp(options));
  try {
    await run(running.origin);
  } finally {
    await running.close();
  }
}

function json(value, method = 'POST') {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  };
}

test('health подтверждает БД и не раскрывает Express', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const { response, body } = await request(origin, '/api/health');
    assert.equal(response.status, 200);
    assert.deepEqual(body, { data: { status: 'ok', database: 'connected' } });
    assert.equal(response.headers.get('x-powered-by'), null);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  });
});

test('GET списка применяет четыре фильтра', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const answer = await request(
      origin,
      '/api/tasks?completed=false&priority=high&categoryId=2&q=%D0%BC%D0%BE%D0%B4%D0%B5%D0%BB%D1%8C',
    );
    assert.equal(answer.response.status, 200);
    assert.deepEqual(
      answer.body.data.map((task) => task.id),
      [4],
    );
    assert.equal(answer.body.meta.total, 1);
  });
});

test('GET по id различает неверный, отсутствующий и существующий id', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    assert.equal((await request(origin, '/api/tasks/0')).response.status, 400);
    assert.equal((await request(origin, '/api/tasks/999')).response.status, 404);
    const found = await request(origin, '/api/tasks/4');
    assert.equal(found.response.status, 200);
    assert.equal(found.body.data.title, 'Подготовить модель задач');
  });
});

test('POST → PATCH → DELETE сохраняет контракт', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const created = await request(
      origin,
      '/api/tasks',
      json({ title: '  Проверить тесты  ', priority: 'high', categoryId: 2 }),
    );
    assert.equal(created.response.status, 201);
    assert.equal(created.body.data.title, 'Проверить тесты');
    assert.equal(created.response.headers.get('location'), `/api/tasks/${created.body.data.id}`);

    const updated = await request(
      origin,
      `/api/tasks/${created.body.data.id}`,
      json({ completed: true }, 'PATCH'),
    );
    assert.equal(updated.response.status, 200);
    assert.equal(updated.body.data.completed, true);
    assert.equal(updated.body.data.title, 'Проверить тесты');

    const deleted = await request(origin, `/api/tasks/${created.body.data.id}`, {
      method: 'DELETE',
    });
    assert.equal(deleted.response.status, 204);
    assert.equal(deleted.body, null);
  });
});

test('debug reset доступен только при явном включении', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    assert.equal(
      (await request(origin, '/api/debug/reset', { method: 'POST' })).response.status,
      404,
    );
  });
  await withApi({ store: createFakeStore(), enableDebugReset: true }, async (origin) => {
    const answer = await request(origin, '/api/debug/reset', { method: 'POST' });
    assert.equal(answer.response.status, 200);
    assert.deepEqual(answer.body, { data: { reset: true, total: 3 } });
  });
});

test('POST отклоняет неверный media type, пустой и сломанный JSON', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    for (const [type, body, status, code] of [
      ['text/plain', '{}', 415, 'UNSUPPORTED_MEDIA_TYPE'],
      ['application/json', '', 400, 'INVALID_JSON'],
      ['application/json', '{', 400, 'INVALID_JSON'],
    ]) {
      const answer = await request(origin, '/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': type },
        body,
      });
      assert.equal(answer.response.status, status);
      assert.equal(answer.body.error.code, code);
    }
  });
});
test('валидация отклоняет неизвестное поле и несуществующую категорию без изменения данных', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const before = await request(origin, '/api/tasks');
    for (const [key, value] of [
      ['extra', 1],
      ['categoryId', 999],
    ]) {
      const answer = await request(
        origin,
        '/api/tasks/4',
        json({ title: 'Другое название', [key]: value }, 'PATCH'),
      );
      assert.equal(answer.response.status, 400);
      assert.equal(answer.body.error.code, 'VALIDATION_ERROR');
      assert.ok(Object.hasOwn(answer.body.error.details, key));
      assert.deepEqual((await request(origin, '/api/tasks')).body, before.body);
    }
  });
});
test('405 содержит Allow, а OPTIONS возвращает CORS-заголовки', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const path = '/api/tasks/4';
    const put = await request(origin, path, { method: 'PUT' });
    assert.equal(put.response.status, 405);
    assert.equal(put.body.error.code, 'METHOD_NOT_ALLOWED');
    assert.equal(put.response.headers.get('allow'), 'GET, HEAD, PATCH, DELETE, OPTIONS');
    const { response, body } = await request(origin, path, { method: 'OPTIONS' });
    assert.equal(response.status, 204);
    assert.equal(body, null);
    assert.equal(response.headers.get('access-control-allow-origin'), '*');
    assert.match(response.headers.get('access-control-allow-methods'), /PATCH/);
    assert.match(response.headers.get('access-control-allow-headers'), /Content-Type/i);
  });
});
test('SQLSTATE внешнего ключа и соединения переводятся в безопасные ошибки API', async () => {
  for (const [code, status, expected] of [
    ['23503', 400, 'VALIDATION_ERROR'],
    ['08006', 503, 'DATABASE_UNAVAILABLE'],
  ]) {
    const store = createFakeStore();
    store.createTask = async () => {
      throw Object.assign(new Error('private-marker'), { code });
    };
    await withApi({ store }, async (origin) => {
      const { response, body } = await request(
        origin,
        '/api/tasks',
        json({ title: 'Проверка', priority: 'low', categoryId: 1 }),
      );
      assert.equal(response.status, status);
      assert.equal(body.error.code, expected);
      if (status === 400) {
        assert.ok(body.error.details.categoryId);
      }
      assert.doesNotMatch(JSON.stringify(body), /private-marker|23503|08006/);
    });
  }
});
test('гонка удаления между requireTask и PATCH возвращает 404', async () => {
  const store = createFakeStore();
  const update = store.updateTask;
  store.updateTask = async (id, changes) => {
    assert.equal(await store.deleteTask(id), true);
    return update(id, changes);
  };
  await withApi({ store }, async (origin) => {
    const { response, body } = await request(
      origin,
      '/api/tasks/4',
      json({ completed: true }, 'PATCH'),
    );
    assert.equal(response.status, 404);
    assert.equal(body.error.code, 'TASK_NOT_FOUND');
    assert.equal(body.error.details.id, 4);
    assert.equal(await store.getTask(4), null);
  });
});
test('Вариант 7. Ответы 500 и 503 скрывают внутренние сведения PostgreSQL', async () => {
  for (const [code, status, expected] of [
    ['08006', 503, 'DATABASE_UNAVAILABLE'],
    ['XX000', 500, 'INTERNAL_ERROR'],
  ]) {
    const store = createFakeStore();
    store.ping = async () => {
      throw Object.assign(new Error('driver-marker'), {
        code,
        detail: 'detail-marker',
        constraint: 'constraint-marker',
      });
    };
    await withApi({ store }, async (origin) => {
      const { response, body } = await request(origin, '/api/health');
      assert.equal(response.status, status);
      assert.deepEqual(Object.keys(body), ['error']);
      assert.deepEqual(Object.keys(body.error).sort(), ['code', 'message']);
      assert.equal(body.error.code, expected);
      assert.equal(typeof body.error.message, 'string');
      assert.ok(body.error.message.trim());
      const visible = JSON.stringify([body, ...response.headers]);
      for (const token of [code, 'driver-marker', 'detail-marker', 'constraint-marker']) {
        assert.ok(!visible.includes(token), 'Обнаружена утечка в HTTP ' + status);
      }
    });
  }
});
