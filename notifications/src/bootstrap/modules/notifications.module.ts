import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { COMMAND_HANDLERS } from '../../application/commands/index.js';
import { DeliveryJournal } from '../../application/delivery/delivery-journal.service.js';
import { ProcessOnceService } from '../../application/delivery/process-once.service.js';
import { PERSISTENCE_PROVIDERS } from './persistence.providers.js';
import { SENDER_PROVIDERS } from './senders.providers.js';
import { TEMPLATE_PROVIDERS } from './templates.providers.js';

/** Application layer (use cases on the CommandBus) with its ports bound to their adapters. */
@Module({
  imports: [CqrsModule],
  providers: [
    ...COMMAND_HANDLERS,
    ProcessOnceService,
    DeliveryJournal,
    ...PERSISTENCE_PROVIDERS,
    ...SENDER_PROVIDERS,
    ...TEMPLATE_PROVIDERS,
  ],
})
export class NotificationsModule {}
