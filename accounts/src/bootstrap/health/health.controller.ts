import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Public } from '../../shared/presentation/security/public.decorator.js';


@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly dataSource: DataSource) {}

  // Sonde « vivant » : répond tant que le processus tourne.
  @Get('live')
  live() {
    return { status: 'UP' };
  }

  // Sonde « prêt » : vérifie que la base de données répond.
  @Get('ready')
  async ready() {
    try {
      await this.dataSource.query('SELECT 1');
      return { status: 'UP' };
    } catch {
      throw new ServiceUnavailableException({ status: 'DOWN' });
    }
  }
}