export function createShutdown({ server, pool, logger, timeoutMs = 10000 }) {
  let pending;
  return function shutdown(signal) {
    if (pending) {
      return pending;
    }
    let timer;
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Shutdown timeout')), timeoutMs);
    });
    const close = async () => {
      try {
        await new Promise((resolve, reject) =>
          server.close((error) => (error ? reject(error) : resolve())),
        );
      } finally {
        await pool.end();
      }
    };
    pending = Promise.race([close(), deadline])
      .then(() => logger.info('shutdown_complete', { signal }))
      .catch((error) => {
        server.closeAllConnections?.();
        logger.error('shutdown_failed', { signal });
        throw error;
      })
      .finally(() => clearTimeout(timer));
    return pending;
  };
}
