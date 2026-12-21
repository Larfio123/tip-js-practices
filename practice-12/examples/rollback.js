import assert from 'node:assert/strict';
import { readConfig } from '../src/config.js';
import { createPool } from '../src/db.js';
import { createPostgresStore } from '../src/store.js';

const config = readConfig();
if (!config.enableDebugReset) throw new Error('Включите reset только для учебной базы.');
const pool = createPool(config.connectionString);
const store = createPostgresStore(pool);
let released = false;
let rolledBack = false;

// Подменяем только момент сбоя. Все команды выполняет настоящий PostgreSQL.
const faultyStore = createPostgresStore({
  query: pool.query.bind(pool),
  async connect() {
    const client = await pool.connect();
    return {
      async query(sql) {
        assert.notEqual(sql, 'COMMIT', 'Проверка должна завершиться до COMMIT.');
        const result = await client.query(sql);
        if (sql === 'DELETE FROM public.categories') {
          const { rows } = await client.query(
            'SELECT (SELECT count(*) FROM public.categories) AS categories, count(*) AS tasks FROM public.tasks',
          );
          console.log('Внутри транзакции', rows[0]);
          assert.deepEqual(rows[0], { categories: '0', tasks: '0' });
          return client.query('SELECT 1 / 0');
        }
        if (sql === 'ROLLBACK') rolledBack = true;
        return result;
      },
      release(discard) {
        client.release(discard);
        released = true;
      },
    };
  },
});

try {
  const snapshot = async () => [await store.listCategories(), await store.listTasks()];
  const before = await snapshot();
  assert.ok(before.every(rows => rows.length > 0));
  await assert.rejects(faultyStore.reset(), { code: '22012' });
  assert.ok(rolledBack && released);
  const after = await snapshot();
  assert.deepEqual(after, before);
  console.log('SQLSTATE 22012, ROLLBACK, release. Все строки совпали.');
  console.log('После отката', { categories: after[0].length, tasks: after[1].length });
} finally {
  await pool.end();
}
