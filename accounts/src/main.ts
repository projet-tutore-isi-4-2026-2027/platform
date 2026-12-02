import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { AppModule } from './bootstrap/config/app.module.js';
import { ProblemDetailsFilter } from './shared/presentation/filters/problem-details.filter.js';
import { validationExceptionFactory } from './shared/presentation/filters/validation-exception.factory.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // X-Correlation-Id : repris s'il est fourni, sinon créé, puis renvoyé dans la réponse (spécification 5.1)
  app.use((req: Request, res: Response, next: NextFunction) => {
    const correlationId = req.header('x-correlation-id') || randomUUID();
    req.headers['x-correlation-id'] = correlationId;
    res.setHeader('X-Correlation-Id', correlationId);
    next();
  });

  // Les routes métier commencent par /api/v1 ; les sondes de santé restent à /health/...
  app.setGlobalPrefix('api/v1', { exclude: ['health/live', 'health/ready'] });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    }),
  );
  app.useGlobalFilters(new ProblemDetailsFilter());

  const port = Number(app.get(ConfigService).get('PORT', '8082'));
  await app.listen(port);
}
void bootstrap().catch((error: unknown) => {
  console.error('Failed to bootstrap accounts service', error);
  process.exitCode = 1;
});
