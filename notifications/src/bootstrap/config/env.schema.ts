import { join } from 'node:path';
import { z } from 'zod';

const Bool = z
  .enum(['true', 'false'])
  .default('false')
  .transform((value) => value === 'true');

const Optional = z
  .string()
  .optional()
  .transform((value) => value || undefined);

/** Every environment variable of the service (architecture 19.7), checked at start-up. */
export const EnvSchema = z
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
    SMTP_USER: Optional,
    SMTP_PASSWORD: Optional,
    SMTP_FROM: z.string().min(3),

    TEMPLATES_DIR: z
      .string()
      .default(join(import.meta.dirname, '..', '..', '..', 'templates')),
  })
  .refine(
    (env) => env.SMS_PROVIDER !== 'console' || env.NODE_ENV === 'development',
    {
      message:
        'SMS_PROVIDER=console writes the codes in the logs: allowed with NODE_ENV=development only',
      path: ['SMS_PROVIDER'],
    },
  );

export type AppConfig = z.infer<typeof EnvSchema>;
