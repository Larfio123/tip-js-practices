function parsePort(raw) {
  if (!/^\d+$/.test(raw)) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  return port;
}

function parseBoolean(raw, name) {
  if (raw === undefined) {
    return false;
  }
  if (raw === 'true') {
    return true;
  }
  if (raw === 'false') {
    return false;
  }
  throw new Error(`${name} должен быть true или false.`);
}

export function readConfig(env = process.env) {
  const connectionString = env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('Не задан DATABASE_URL. Создайте .env по образцу .env.example.');
  }
  const host = env.API_HOST ?? '127.0.0.1';
  const environment = env.NODE_ENV ?? 'development';
  const logLevel = env.LOG_LEVEL ?? 'info';
  const releaseVersion = env.RELEASE_VERSION ?? '0.0.0-local';
  const corsOrigin = env.CORS_ORIGIN ?? '*';
  const enableDebugReset = parseBoolean(env.ENABLE_DEBUG_RESET, 'ENABLE_DEBUG_RESET');
  if (typeof host !== 'string' || !/^\S{1,255}$/.test(host)) {
    throw new Error('Недопустимый API_HOST');
  }
  if (!['development', 'test', 'production'].includes(environment)) {
    throw new Error('Недопустимый NODE_ENV');
  }
  if (!['debug', 'info', 'warn', 'error'].includes(logLevel)) {
    throw new Error('Недопустимый LOG_LEVEL');
  }
  if (typeof releaseVersion !== 'string' || !/^[a-zA-Z0-9._-]{1,64}$/.test(releaseVersion)) {
    throw new Error('Недопустимый RELEASE_VERSION');
  }
  if (environment === 'production' && enableDebugReset) {
    throw new Error('ENABLE_DEBUG_RESET запрещён в production');
  }
  if (corsOrigin === '*') {
    if (environment === 'production') {
      throw new Error('Укажите конкретный CORS_ORIGIN в production');
    }
  } else {
    const url = URL.parse(corsOrigin);
    if (
      !url ||
      !['http:', 'https:'].includes(url.protocol) ||
      url.origin !== corsOrigin ||
      url.hostname.includes('*')
    ) {
      throw new Error('Недопустимый CORS_ORIGIN');
    }
  }
  return {
    host,
    environment,
    logLevel,
    releaseVersion,
    corsOrigin,
    enableDebugReset,
    port: parsePort(env.API_PORT ?? '5505'),
    connectionString,
  };
}
