import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Les routes métier commencent par /api/v1 ; les sondes de santé restent à /health/...
  app.setGlobalPrefix('api/v1', { exclude: ['health/live', 'health/ready'] });

  const port = Number(app.get(ConfigService).get('PORT', '8082'));
  await app.listen(port);
}
bootstrap();