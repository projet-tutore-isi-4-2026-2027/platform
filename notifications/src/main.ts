import 'reflect-metadata';
import { ConsoleLogger, type LogLevel } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './bootstrap/app.module.js';
import { loadConfig } from './bootstrap/config/load-config.js';

const LEVELS: LogLevel[] = [
  'fatal',
  'error',
  'warn',
  'log',
  'debug',
  'verbose',
];

async function bootstrap() {
  const config = loadConfig();
  const logLevels = LEVELS.slice(0, LEVELS.indexOf(config.LOG_LEVEL) + 1);

  // Structured JSON logs (architecture 19.8), readable text locally
  const logger = new ConsoleLogger('notifications', {
    json: config.NODE_ENV !== 'development',
    logLevels,
  });

  const app = await NestFactory.create(AppModule.register(config), { logger });
  app.enableShutdownHooks();
  await app.listen(config.PORT);
  logger.log(
    `Notifications listening on port ${config.PORT} (SMS provider: ${config.SMS_PROVIDER})`,
  );
}

void bootstrap();
