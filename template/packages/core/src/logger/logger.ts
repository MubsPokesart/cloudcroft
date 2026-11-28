export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogFields = Readonly<Record<string, unknown>>;

export interface Logger {
  debug(message: string, fields?: LogFields): void;
  info(message: string, fields?: LogFields): void;
  warn(message: string, fields?: LogFields): void;
  error(message: string, fields?: LogFields): void;
  child(scope: string): Logger;
}

export interface LogRecord {
  readonly level: LogLevel;
  readonly scope: string;
  readonly message: string;
  readonly time: string;
  readonly fields: LogFields;
}

export type LogSink = (record: LogRecord) => void;

const LEVEL_ORDER: Readonly<Record<LogLevel, number>> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

export const consoleSink: LogSink = (record) => {
  const line = `[${record.scope}] ${record.message}`;
  switch (record.level) {
    case "debug": {
      console.debug(line, record.fields);
      return;
    }
    case "info": {
      console.info(line, record.fields);
      return;
    }
    case "warn": {
      console.warn(line, record.fields);
      return;
    }
    case "error": {
      console.error(line, record.fields);
      return;
    }
  }
};

export interface LoggerOptions {
  readonly minLevel?: LogLevel;
  readonly sink?: LogSink;
}

/**
 * Structured, scoped logger. The only approved replacement for `console.*` in app code.
 */
export function createLogger(scope: string, options: LoggerOptions = {}): Logger {
  const { minLevel = "info", sink = consoleSink } = options;
  const emit = (level: LogLevel, message: string, fields: LogFields = {}): void => {
    if (LEVEL_ORDER[level] < LEVEL_ORDER[minLevel]) {
      return;
    }
    sink({ level, scope, message, fields, time: new Date().toISOString() });
  };
  return {
    debug: (message, fields) => emit("debug", message, fields),
    info: (message, fields) => emit("info", message, fields),
    warn: (message, fields) => emit("warn", message, fields),
    error: (message, fields) => emit("error", message, fields),
    child: (childScope) => createLogger(`${scope}:${childScope}`, options),
  };
}
