import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RabbitMqConnection } from '../messaging/rabbitmq/rabbitmq.connection.js';

/** The only HTTP routes of the service (auth spec 8), reachable on the internal network only. */
@Controller('health')
export class HealthController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly rabbitMq: RabbitMqConnection,
  ) {}

  @Get('live')
  live() {
    return { status: 'UP' };
  }

  /** Ready = the database answers AND RabbitMQ is connected. */
  @Get('ready')
  async ready() {
    const checks = {
      database: await this.databaseUp(),
      rabbitmq: this.rabbitMq.isConnected(),
    };
    if (!checks.database || !checks.rabbitmq)
      throw new ServiceUnavailableException({ status: 'DOWN', checks });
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
