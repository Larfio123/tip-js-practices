import test from 'node:test';
import assert from 'node:assert/strict';
import { createLogger, requestLogger } from '../../src/logger.js';
import { EventEmitter } from 'node:events';
function capture(level = 'info') {
  const lines = [];
  return {
    lines,
    logger: createLogger({ level, clock: () => 0, output: (line) => lines.push(line) }),
  };
}

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const { logger, lines } = capture();
  logger.info('start', { port: 5505 });
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^[^\n]+\n$/);
  assert.deepEqual(JSON.parse(lines[0]), {
    timestamp: new Date(0).toISOString(),
    level: 'info',
    event: 'start',
    port: 5505,
  });
});

test('logger отбрасывает события ниже настроенного уровня', () => {
  const { logger, lines } = capture('warn');
  for (const level of ['debug', 'info', 'warn', 'error']) {
    logger[level]('event');
  }
  assert.deepEqual(
    lines.map((s) => JSON.parse(s).level),
    ['warn', 'error'],
  );
});

test('logger скрывает password, authorization, cookie и connectionString', () => {
  const { logger, lines } = capture();
  logger.error('db', {
    PASSWORD: 'secret',
    nested: { Authorization: 'secret', cookie: 'secret', connectionString: 'secret' },
  });
  assert.ok(!lines[0].includes('secret'));
  assert.equal(lines[0].split('[REDACTED]').length - 1, 4);
});

test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', () => {
  const { logger, lines } = capture();
  const times = [11, 15.5];
  const res = new EventEmitter();
  const headers = {};
  res.setHeader = (k, v) => {
    headers[k] = v;
  };
  let next = false;
  requestLogger({ logger, createRequestId: () => 'req-7', clock: () => times.shift() })(
    { method: 'GET', path: '/api/tasks', url: '/api/tasks?q=secret', body: { title: 'secret' } },
    res,
    () => {
      next = true;
    },
  );
  assert.equal(next, true);
  assert.equal(headers['X-Request-Id'], 'req-7');
  assert.equal(lines.length, 0);
  res.statusCode = 404;
  res.emit('finish');
  assert.deepEqual(JSON.parse(lines[0]), {
    timestamp: new Date(0).toISOString(),
    level: 'info',
    event: 'http_request',
    method: 'GET',
    path: '/api/tasks',
    status: 404,
    durationMs: 4.5,
    requestId: 'req-7',
  });
});
