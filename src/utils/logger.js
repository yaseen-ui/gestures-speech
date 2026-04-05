/**
 * Simple Logger Utility
 * Console-based logging with timestamps.
 * No external dependencies.
 */

const LEVELS = {
  info: 'INFO',
  warn: 'WARN',
  error: 'ERROR',
  debug: 'DEBUG',
};

function timestamp() {
  return new Date().toISOString();
}

function format(level, ...args) {
  const ts = timestamp();
  const lvl = LEVELS[level] || 'LOG';
  return [`[${ts}] [${lvl}]`, ...args];
}

const logger = {
  info: (...args) => console.log(...format('info', ...args)),
  warn: (...args) => console.warn(...format('warn', ...args)),
  error: (...args) => console.error(...format('error', ...args)),
  debug: (...args) => {
    if (process.env.NODE_ENV === 'development') {
      console.debug(...format('debug', ...args));
    }
  },
};

module.exports = { logger };
