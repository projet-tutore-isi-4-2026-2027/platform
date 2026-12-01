import type { Provider } from '@nestjs/common';
import { Clock } from '../../application/ports/clock.port.js';
import { TemplateRenderer } from '../../application/ports/template-renderer.port.js';
import { SystemClock } from '../../infrastructure/clock/system-clock.js';
import { FileTemplateRenderer } from '../../infrastructure/templates/file-template-renderer.js';
import { TemplateFileLoader } from '../../infrastructure/templates/template-file-loader.js';
import { APP_CONFIG } from '../config/app-config.module.js';
import type { AppConfig } from '../config/env.schema.js';

/** TemplateRenderer and Clock ports -> adapters. */
export const TEMPLATE_PROVIDERS: Provider[] = [
  {
    provide: TemplateRenderer,
    inject: [APP_CONFIG],
    useFactory: (config: AppConfig) =>
      new FileTemplateRenderer(new TemplateFileLoader(config.TEMPLATES_DIR)),
  },
  { provide: Clock, useClass: SystemClock },
];
