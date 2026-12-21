import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './support/http.js';

test('Запись и сброс в одном приложении не меняют данные другого', async t => {
  const a = await fixture(t);
  const b = await fixture(t);
  const create = async (server, title) => {
    const result = await server.request('/tasks', {
      method: 'POST', value: { title, priority: 'medium', categoryId: 2 },
    });
    assert.equal(result.status, 201);
    return result.body.data.id;
  };
  const id = await create(a, 'Первая копия');
  assert.equal((await b.request('/tasks/' + id)).status, 404);
  assert.equal(await create(b, 'Вторая копия'), id);
  assert.equal((await a.request('/tasks/' + id)).body.data.title, 'Первая копия');
  assert.equal((await a.request('/debug/reset', { method: 'POST' })).status, 200);
  assert.equal((await a.request('/tasks/' + id)).status, 404);
  assert.equal((await b.request('/tasks/' + id)).body.data.title, 'Вторая копия');
});
