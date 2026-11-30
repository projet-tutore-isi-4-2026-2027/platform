import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module.js';
import { IdentityEventsConsumer } from './identity-events.consumer.js';
import { IdentityEventsHandler } from './identity-events.handler.js';

@Module({
  imports: [AccountsModule],
  providers: [IdentityEventsHandler, IdentityEventsConsumer],
})
export class MessagingModule {}