import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../../src/app.js';
import { readConfig } from '../../src/config.js';
import { startServer, request } from '../support/http.js';
import { createFakeStore } from '../support/fake-store.js';

const env = { NODE_ENV: 'production', DATABASE_URL: 'local' };
test('Вариант 7. Production требует один конкретный origin', () => {
  for (const CORS_ORIGIN of [
    undefined,
    '*',
    '',
    'https://*.example',
    'https://ui.example/a',
    'null',
    'https://a.example,https://b.example',
  ]) {
    assert.throws(() => readConfig({ ...env, CORS_ORIGIN }), /CORS_ORIGIN/);
  }
  assert.equal(readConfig({ DATABASE_URL: 'local' }).corsOrigin, '*');
});
test('Вариант 7. Доступ к ответу и preflight только для указанного origin', async () => {
  const allowed = 'http://127.0.0.1:5173';
  const config = readConfig({ ...env, CORS_ORIGIN: allowed });
  const server = await startServer(
    createApp({ store: createFakeStore(), corsOrigin: config.corsOrigin }),
  );
  try {
    for (const method of ['GET', 'OPTIONS']) {
      for (const origin of [allowed, 'http://127.0.0.1:51730', 'https://other.example']) {
        const headers = { Origin: origin };
        if (method === 'OPTIONS') {
          headers['Access-Control-Request-Method'] = 'PATCH';
        }
        const { response } = await request(server.origin, '/api/tasks/4', { method, headers });
        assert.equal(response.status, method === 'GET' ? 200 : 204);
        assert.equal(
          response.headers.get('access-control-allow-origin'),
          origin === allowed ? allowed : null,
        );
        assert.match(response.headers.get('vary'), /Origin/);
        assert.ok(response.headers.get('x-request-id'));
      }
    }
  } finally {
    await server.close();
  }
});
