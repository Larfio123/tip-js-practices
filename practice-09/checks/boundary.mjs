import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';

test('Граница безопасного id в адресе и фильтре категории', async t => {
  const server = createApp().listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/api/tasks';
  const max = Number.MAX_SAFE_INTEGER;
  const missing = await fetch(base + '/' + max);
  assert.equal(missing.status, 404);
  assert.equal((await missing.json()).error.details.id, max);
  const empty = await fetch(base + '?categoryId=' + max);
  assert.equal(empty.status, 200);
  assert.deepEqual((await empty.json()).data, []);
  for (const [prefix, code] of [['/', 'INVALID_ID'], ['?categoryId=', 'INVALID_QUERY']]) {
    const invalid = await fetch(base + prefix + (max + 1));
    assert.equal(invalid.status, 400);
    assert.equal((await invalid.json()).error.code, code);
  }
});
