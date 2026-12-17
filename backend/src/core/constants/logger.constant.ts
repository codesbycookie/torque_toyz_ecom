import chalk from 'chalk';
import { ENV, ENVCONFIG } from '@config/env.config.ts';
import { ErrorLog } from '@db/models/errorlog.model.ts';

type LogLevel = 'info' | 'success' | 'warn' | 'error' | 'debug';

const SENSITIVE_KEY_PATTERN =
  /password|passwd|otp|token|secret|signature|authorization|cookie|api_?key|private_?key|cvv|card_?number/i;

export function redactSensitive(value: any, depth = 0): any {
  if (depth > 6 || value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitive(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSensitive(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

export function log(level: LogLevel = 'info', message: string, ...args: any[]) {
  if (ENVCONFIG.prod) return;

  if (level === 'debug' && !ENVCONFIG.debug) return;

  const timestamp = chalk.gray(new Date().toLocaleTimeString());

  const styles: Record<LogLevel, string> = {
    info: chalk.blue('ℹ INFO'),
    success: chalk.green('✔ SUCCESS'),
    warn: chalk.yellow('⚠ WARN'),
    error: chalk.red('✖ ERROR'),
    debug: chalk.magenta('🐛 DEBUG'),
  };

  const label = styles[level] ?? chalk.white('LOG');

  const output = `${timestamp} ${label} ${message}`;

  if (level === 'error') {
    console.error(output, ...args);
  } else if (level === 'warn') {
    console.warn(output, ...args);
  } else {
    console.log(output, ...args);
  }
}

export async function logErrorToDB(err: any) {
  try {
    await ErrorLog.create({
      requestId: err.requestId,
      method: err.method,
      route: err.route,
      caller: err.caller,
      statusCode: err.statusCode || 500,
      message: err.message,
      stack: err.stack,
    });
  } catch (dbErr) {
    console.error('Failed to persist error log:', dbErr);
  }
}
