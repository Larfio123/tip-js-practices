import test from 'node:test';
import assert from 'node:assert/strict';
import { readConfig } from '../../src/config.js';
const config = (env) => readConfig({ DATABASE_URL: 'local', ...env });

test('readConfig читает API_HOST и отклоняет пробельное значение', () => {
  assert.equal(config({ API_HOST: '0.0.0.0' }).host, '0.0.0.0');
  assert.equal(config({}).host, '127.0.0.1');
  for (const API_HOST of ['', ' ', 'a b', 'a'.repeat(256)]) {
    assert.throws(() => config({ API_HOST }), /API_HOST/);
  }
});

test('readConfig применяет безопасные значения NODE_ENV, LOG_LEVEL и RELEASE_VERSION', () => {
  const c = config({});
  assert.equal(c.environment, 'development');
  assert.equal(c.logLevel, 'info');
  assert.equal(c.releaseVersion, '0.0.0-local');
  const env = config({ NODE_ENV: 'test', LOG_LEVEL: 'warn', RELEASE_VERSION: '1.0.0-rc_2' });
  assert.equal(env.environment, 'test');
  assert.equal(env.logLevel, 'warn');
  assert.equal(env.releaseVersion, '1.0.0-rc_2');
});

test('readConfig отклоняет неизвестные environment, log level и release version', () => {
  for (const [key, value] of [
    ['NODE_ENV', 'dev'],
    ['LOG_LEVEL', 'trace'],
    ['RELEASE_VERSION', 'bad name'],
    ['RELEASE_VERSION', ''],
    ['RELEASE_VERSION', 'v'.repeat(65)],
  ]) {
    assert.throws(() => config({ [key]: value }), new RegExp(key));
  }
});

test('readConfig запрещает ENABLE_DEBUG_RESET=true в production', () => {
  const env = { NODE_ENV: 'production', CORS_ORIGIN: 'https://demo.example' };
  assert.throws(() => config({ ...env, ENABLE_DEBUG_RESET: 'true' }), /ENABLE_DEBUG_RESET/);
  assert.equal(config(env).enableDebugReset, false);
});
