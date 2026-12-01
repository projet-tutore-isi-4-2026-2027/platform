import { join } from 'node:path';
import { z } from 'zod';

const Bool = z
  .enum(['true', 'false'])
  .default('false')
  .transform((v) => v === 'true');

/** All the configuration comes from environment variables (architecture 19.7), checked at start-up. */
const Env = z
  .object({
    NODE_ENV: z
      .enum(['development', 'staging', 'production', 'test'])
      .default('production'),
    PORT: z.coerce.number().int().positive().default(8083),
    LOG_LEVEL: z.enum(['error', 'warn', 'log', 'debug']).default('log'),

    DB_HOST: z.string().min(1),
    DB_PORT: z.coerce.number().int().positive().default(5432),
    DB_NAME: z.string().min(1),
    DB_USER: z.string().min(1),
    DB_PASSWORD: z.string().min(1),
    DB_MIGRATIONS_RUN: Bool.default('true'),

    RABBITMQ_URL: z.string().url(),

    SMS_PROVIDER: z.enum(['disabled', 'console']).default('disabled'),

    SMTP_HOST: z.string().min(1),
    SMTP_PORT: z.coerce.number().int().positive().default(587),
    SMTP_SECURE: Bool,
    SMTP_USER: z
      .string()
      .optional()
      .transform((v) => v || undefined),
    SMTP_PASSWORD: z
      .string()
      .optional()
      .transform((v) => v || undefined),
    SMTP_FROM: z.string().min(3),

    TEMPLATES_DIR: z
      .string()
      .default(join(import.meta.dirname, '..', '..', 'templates')),
  })
  .refine(
    (env) => env.SMS_PROVIDER !== 'console' || env.NODE_ENV === 'development',
    {
      message:
        'SMS_PROVIDER=console writes the codes in the logs: allowed with NODE_ENV=development only',
      path: ['SMS_PROVIDER'],
    },
  );

export type AppConfig = z.infer<typeof Env>;
export const APP_CONFIG = Symbol('APP_CONFIG');

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = Env.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('\n  ');
    throw new Error(`Invalid configuration:\n  ${problems}`);
  }
  return parsed.data;
}
