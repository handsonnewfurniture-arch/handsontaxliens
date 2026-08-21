/**
 * Simple Logger (Fallback)
 * Basic console logging for testing
 */

const logger = {
  trace: (obj, msg) => {
    if (msg) console.log(`[TRACE] ${msg}`, obj);
    else console.log(`[TRACE]`, obj);
  },
  debug: (obj, msg) => {
    if (process.env.LOG_LEVEL === 'debug') {
      if (msg) console.log(`[DEBUG] ${msg}`, obj);
      else console.log(`[DEBUG]`, obj);
    }
  },
  info: (obj, msg) => {
    if (msg) console.log(`[INFO] ${msg}`, obj);
    else console.log(`[INFO]`, obj);
  },
  warn: (obj, msg) => {
    if (msg) console.warn(`[WARN] ${msg}`, obj);
    else console.warn(`[WARN]`, obj);
  },
  error: (obj, msg) => {
    if (msg) console.error(`[ERROR] ${msg}`, obj);
    else console.error(`[ERROR]`, obj);
  },
  fatal: (obj, msg) => {
    if (msg) console.error(`[FATAL] ${msg}`, obj);
    else console.error(`[FATAL]`, obj);
  },
};

export function createLogger(bindings = {}) {
  return logger;
}

export default logger;
