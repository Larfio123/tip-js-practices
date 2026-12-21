import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../../src/app.js';
import { startServer, request } from '../support/http.js';
async function health(store, path) {
  const api = await startServer(createApp({ store, releaseVersion: '1.0.0' }));
  try {
    return await request(api.origin, '/health/' + path);
  } finally {
    await api.close();
  }
}

test('GET /health/live отвечает 200 без обращения к PostgreSQL', async () => {
  let calls = 0;
  const store = new Proxy(
    {},
    {
      get() {
        calls++;
        throw new Error('Вызов БД');
      },
    },
  );
  const { response, body } = await health(store, 'live');
  assert.equal(response.status, 200);
  assert.deepEqual(body, { status: 'ok' });
  assert.equal(calls, 0);
});

test('GET /health/ready отвечает 200 и сообщает версию при доступной базе', async () => {
  let calls = 0;
  const { response, body } = await health(
    {
      async ping() {
        calls++;
        return true;
      },
    },
    'ready',
  );
  assert.equal(calls, 1);
  assert.equal(response.status, 200);
  assert.deepEqual(body, { status: 'ready', version: '1.0.0' });
});

test('GET /health/ready отвечает 503 без внутренних деталей при отказе базы', async () => {
  for (const ping of [
    async () => false,
    async () => {
      throw new Error('private');
    },
  ]) {
    const { response, body } = await health({ ping }, 'ready');
    assert.equal(response.status, 503);
    assert.deepEqual(body, { status: 'not_ready', version: '1.0.0' });
  }
});
