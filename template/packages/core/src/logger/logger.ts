export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | readonly LogValue[]
  | { readonly [key: string]: LogValue };

export type LogFields = { readonly [key: string]: LogValue };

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

const CONSOLE_METHODS: Readonly<Record<LogLevel, (line: string, fields: LogFields) => void>> = {
  debug: (line, fields) => console.debug(line, fields),
  info: (line, fields) => console.info(line, fields),
  warn: (line, fields) => console.warn(line, fields),
  error: (line, fields) => console.error(line, fields),
};

export const consoleSink: LogSink = (record) => {
  CONSOLE_METHODS[record.level](`[${record.scope}] ${record.message}`, record.fields);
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
