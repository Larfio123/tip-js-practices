import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createPostgresStore } from './store.js';

import { once } from 'node:events';
import { createShutdown } from './lifecycle.js';
import { createLogger } from './logger.js';

let pool;
let logger = createLogger();
try {
  const config = readConfig();
  logger = createLogger({ level: config.logLevel });
  pool = createPool(config.connectionString, logger);
  const store = createPostgresStore(pool);
  const app = createApp({
    store,
    logger,
    releaseVersion: config.releaseVersion,
    corsOrigin: config.corsOrigin,
    enableDebugReset: config.enableDebugReset,
  });
  const server = app.listen(config.port, config.host);
  await once(server, 'listening');
  logger.info('server_started', { version: config.releaseVersion, port: config.port });
  const shutdown = createShutdown({ server, pool, logger });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, async () => {
      try {
        await shutdown(signal);
        process.exitCode = 0;
      } catch {
        process.exitCode = 1;
        // Активный сокет драйвера может удерживать процесс после таймаута.
        setTimeout(() => process.exit(1), 100).unref();
      }
    });
  }
} catch {
  logger.error('startup_failed');
  process.exitCode = 1;
  await pool?.end().catch(() => {});
}
