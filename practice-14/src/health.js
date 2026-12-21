import { Router } from 'express';

export function createHealthRouter({ store, releaseVersion }) {
  const router = Router();
  router.get('/live', (_req, res) => res.json({ status: 'ok' }));
  router.get('/ready', async (_req, res) => {
    try {
      if (await store.ping()) {
        return res.json({ status: 'ready', version: releaseVersion });
      }
    } catch {
      // Ошибки подключения не должны попадать в публичный ответ.
    }
    return res.status(503).json({ status: 'not_ready', version: releaseVersion });
  });
  return router;
}
