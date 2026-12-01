import { Global, Module, type DynamicModule } from '@nestjs/common';
import type { AppConfig } from './env.schema.js';

/** Injection token of the checked configuration. */
export const APP_CONFIG = Symbol('APP_CONFIG');

/** Makes the configuration available to every module. */
@Global()
@Module({})
export class AppConfigModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: AppConfigModule,
      providers: [{ provide: APP_CONFIG, useValue: config }],
      exports: [APP_CONFIG],
    };
  }
}
