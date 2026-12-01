import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IdentityEventsConsumer } from '../messaging/identity-events.consumer.js';

/** The only HTTP routes of the service (auth spec 8): reachable on the internal network only. */
@Controller('health')
export class HealthController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly consumer: IdentityEventsConsumer,
  ) {}

  @Get('live')
  live() {
    return { status: 'UP' };
  }

  /** Ready = database answers AND connected to RabbitMQ. */
  @Get('ready')
  async ready() {
    const checks = {
      database: await this.databaseUp(),
      rabbitmq: this.consumer.isConnected(),
    };
    if (!checks.database || !checks.rabbitmq) {
      throw new ServiceUnavailableException({ status: 'DOWN', checks });
    }
    return { status: 'UP', checks };
  }

  private async databaseUp(): Promise<boolean> {
    try {
      await this.dataSource.query('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }
}
