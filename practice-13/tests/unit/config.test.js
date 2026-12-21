import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

test('readConfig читает полную корректную конфигурацию', () => {
  const config = readConfig({
    API_PORT: '5513',
    DATABASE_URL: 'postgresql://user:password@127.0.0.1:5432/test',
    ENABLE_DEBUG_RESET: 'true',
  });
  assert.deepEqual(config, {
    port: 5513,
    connectionString: 'postgresql://user:password@127.0.0.1:5432/test',
    enableDebugReset: true,
  });
});

test('readConfig использует безопасные значения по умолчанию', () => {
  const config = readConfig({ DATABASE_URL: 'postgresql://example' });
  assert.equal(config.port, 5505);
  assert.equal(config.enableDebugReset, false);
});

test('readConfig отклоняет отсутствие DATABASE_URL и строку из пробелов', () => {
  for (const DATABASE_URL of [undefined, '', '   ']) {
    assert.throws(() => readConfig({ DATABASE_URL }), /Не задан DATABASE_URL/);
  }
});
test('readConfig отклоняет порт вне диапазона и нечисловой порт', () => {
  for (const API_PORT of ['1023', '65536', '5505abc', ' 5505', '1.5', '']) {
    assert.throws(() => readConfig({ DATABASE_URL: 'local', API_PORT }), /API_PORT/);
  }
  for (const port of [1024, 65535]) {
    assert.equal(readConfig({ DATABASE_URL: 'local', API_PORT: String(port) }).port, port);
  }
});
test('readConfig принимает только true или false для ENABLE_DEBUG_RESET', () => {
  for (const value of [true, false]) {
    assert.equal(
      readConfig({ DATABASE_URL: 'local', ENABLE_DEBUG_RESET: String(value) }).enableDebugReset,
      value,
    );
  }
  for (const value of ['TRUE', '0', 'yes', '', true]) {
    assert.throws(
      () => readConfig({ DATABASE_URL: 'local', ENABLE_DEBUG_RESET: value }),
      /ENABLE_DEBUG_RESET/,
    );
  }
});
