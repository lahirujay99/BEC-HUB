import pino from 'pino';
import * as Sentry from '@sentry/nextjs';

const isDev = process.env.NODE_ENV !== 'production';

// Base Pino configuration
const pinoConfig = {
    level: process.env.LOG_LEVEL || (isDev ? 'debug' : 'info'),
    // In development we use pino-pretty for human-readable console logs
    ...(isDev
        ? {
            transport: {
                target: 'pino-pretty',
                options: {
                    colorize: true,
                    translateTime: 'SYS:standard',
                    ignore: 'pid,hostname',
                },
            },
        }
        : {
            // In production, we output raw JSON which Vercel logs/drains will capture
            formatters: {
                level: (label: string) => {
                    return { level: label };
                },
            },
        }),
};

// Create the root logger instance
const rootLogger = pino(pinoConfig);

/**
 * Creates a module-scoped logger that automatically attaches the module name
 * to all log statements. Additionally, it bridges error and fatal logs to Sentry.
 *
 * @param moduleName - The name of the module (e.g., 'boq-extraction', 'auth')
 */
export function createLogger(moduleName: string) {
    const childLogger = rootLogger.child({ module: moduleName });

    // We wrap the logger methods to add custom behavior like sending errors to Sentry
    return {
        debug: (obj: object | string, msg?: string) => childLogger.debug(typeof obj === 'string' ? {} : obj, msg || (typeof obj === 'string' ? obj : '')),
        info: (obj: object | string, msg?: string) => childLogger.info(typeof obj === 'string' ? {} : obj, msg || (typeof obj === 'string' ? obj : '')),
        warn: (obj: object | string, msg?: string) => childLogger.warn(typeof obj === 'string' ? {} : obj, msg || (typeof obj === 'string' ? obj : '')),

        // Critical logs that should also trigger a Sentry error
        error: (obj: any, msg?: string) => {
            childLogger.error(typeof obj === 'string' ? {} : obj, msg || (typeof obj === 'string' ? obj : ''));

            // Bridge to Sentry
            if (typeof window === 'undefined') {
                // Determine the actual error to send. If obj has an 'err' or 'error' property, use it.
                // Otherwise report the object or string.
                const errorToCapture = obj instanceof Error ? obj : (obj.error instanceof Error ? obj.error : (obj.err instanceof Error ? obj.err : new Error(msg || typeof obj === 'string' ? obj : JSON.stringify(obj))));

                Sentry.withScope((scope) => {
                    scope.setTag('module', moduleName);
                    // Add extra context if it's an object
                    if (typeof obj === 'object' && obj !== null && !(obj instanceof Error)) {
                        const { error, err, ...extraContext } = obj;
                        scope.setExtras(extraContext);
                    }
                    Sentry.captureException(errorToCapture);
                });
            }
        },
        fatal: (obj: any, msg?: string) => {
            childLogger.fatal(typeof obj === 'string' ? {} : obj, msg || (typeof obj === 'string' ? obj : ''));

            if (typeof window === 'undefined') {
                const errorToCapture = obj instanceof Error ? obj : (obj.error instanceof Error ? obj.error : (obj.err instanceof Error ? obj.err : new Error(msg || typeof obj === 'string' ? obj : JSON.stringify(obj))));

                Sentry.withScope((scope) => {
                    scope.setTag('module', moduleName);
                    scope.setLevel('fatal');
                    if (typeof obj === 'object' && obj !== null && !(obj instanceof Error)) {
                        const { error, err, ...extraContext } = obj;
                        scope.setExtras(extraContext);
                    }
                    Sentry.captureException(errorToCapture);
                });
            }
        }
    };
}
