import test from 'node:test';
import assert from 'node:assert/strict';
import { createShutdown } from '../../src/lifecycle.js';
function setup(close = (done) => done(), timeoutMs = 500) {
  const calls = [];
  const shutdown = createShutdown({
    timeoutMs,
    server: {
      close(done) {
        calls.push('close');
        close(done);
      },
    },
    pool: {
      async end() {
        calls.push('end');
      },
    },
    logger: {
      info(event) {
        calls.push(event);
      },
      error(event) {
        calls.push(event);
      },
    },
  });
  return { calls, shutdown };
}

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  let finish;
  const { calls, shutdown } = setup((done) => {
    finish = done;
  });
  const pending = shutdown('SIGTERM');
  assert.deepEqual(calls, ['close']);
  finish();
  await pending;
  assert.deepEqual(calls, ['close', 'end', 'shutdown_complete']);
});

test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  const { calls, shutdown } = setup();
  const pending = shutdown('SIGINT');
  assert.equal(shutdown('SIGTERM'), pending);
  await pending;
  assert.equal(shutdown('SIGINT'), pending);
  assert.deepEqual(calls, ['close', 'end', 'shutdown_complete']);
});

test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const { calls, shutdown } = setup(() => {}, 15);
  await assert.rejects(shutdown('SIGTERM'), /timeout/);
  assert.deepEqual(calls, ['close', 'shutdown_failed']);
});
