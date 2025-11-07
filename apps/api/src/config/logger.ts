type LogLevel = 'error' | 'warn' | 'info' | 'debug';

const LOG_LEVEL_ORDER: Record<LogLevel, number> = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3
};

const currentLevel: LogLevel = (process.env.LOG_LEVEL as LogLevel) ?? 'info';

const canLog = (level: LogLevel): boolean =>
  LOG_LEVEL_ORDER[level] <= LOG_LEVEL_ORDER[currentLevel];

export const logger = {
  info: (...args: unknown[]): void => {
    if (canLog('info')) console.info('[INFO]', ...args);
  },
  warn: (...args: unknown[]): void => {
    if (canLog('warn')) console.warn('[WARN]', ...args);
  },
  error: (...args: unknown[]): void => {
    if (canLog('error')) console.error('[ERROR]', ...args);
  },
  debug: (...args: unknown[]): void => {
    if (canLog('debug')) console.debug('[DEBUG]', ...args);
  }
};
