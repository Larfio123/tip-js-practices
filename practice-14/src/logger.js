import { randomUUID } from 'node:crypto';

const levels = ['debug', 'info', 'warn', 'error'];
const privateKey = /^(password|authorization|cookie|connectionString)$/i;

export function createLogger({
  level = 'info',
  output = process.stdout,
  clock = () => new Date(),
} = {}) {
  const threshold = levels.indexOf(level);
  if (threshold < 0) {
    throw new TypeError('Неизвестный уровень журнала');
  }
  function log(severity, event, fields = {}) {
    if (levels.indexOf(severity) < threshold) {
      return;
    }
    const entry = { ...fields, timestamp: new Date(clock()).toISOString(), level: severity, event };
    const line =
      JSON.stringify(entry, (key, value) => (privateKey.test(key) ? '[REDACTED]' : value)) + '\n';
    if (typeof output === 'function') {
      output(line);
    } else {
      output.write(line);
    }
  }
  return Object.fromEntries(
    levels.map((name) => [name, (event, fields) => log(name, event, fields)]),
  );
}

export function requestLogger({
  logger,
  createRequestId = randomUUID,
  clock = () => performance.now(),
}) {
  return (req, res, next) => {
    const requestId = createRequestId();
    const start = clock();
    const path = req.path;
    res.setHeader('X-Request-Id', requestId);
    res.once('finish', () =>
      logger.info('http_request', {
        requestId,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs: clock() - start,
      }),
    );
    next();
  };
}
