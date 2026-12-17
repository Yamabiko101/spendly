// A tiny logger. Real projects use a library (pino, winston); the idea is the same:
// one function per level, a timestamp, and nothing printed while tests run.

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };

function currentLevel() {
  if (process.env.NODE_ENV === 'test') return LEVELS.error + 1; // silent in tests
  return LEVELS[process.env.LOG_LEVEL] ?? LEVELS.info;
}

function write(level, message, extra) {
  if (LEVELS[level] < currentLevel()) return;
  const time = new Date().toISOString().slice(11, 19);
  const line = `${time} ${level.toUpperCase().padEnd(5)} ${message}`;
  const out = level === 'error' ? console.error : console.log;
  if (extra === undefined) out(line);
  else out(line, extra);
}

export const logger = {
  debug: (message, extra) => write('debug', message, extra),
  info: (message, extra) => write('info', message, extra),
  warn: (message, extra) => write('warn', message, extra),
  error: (message, extra) => write('error', message, extra),
};
