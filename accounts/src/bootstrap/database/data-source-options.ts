import { DataSourceOptions } from 'typeorm';

export function buildDataSourceOptions(): DataSourceOptions {
  return {
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    database: process.env.DB_NAME,
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    schema: process.env.DB_SCHEMA ?? 'accounts_profiles',
    entities: [
      __dirname +
        '/../../profiles/infrastructure/persistence/entities/*.orm-entity{.ts,.js}',
    ],
    migrations: [
      __dirname +
        '/../../profiles/infrastructure/persistence/migrations/*{.ts,.js}',
    ],
    synchronize: false,
  };
}
