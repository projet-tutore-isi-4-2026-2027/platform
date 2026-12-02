import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProfilesFacade } from './api/profiles.facade.js';
import { AnonymizeAccountHandler } from './application/commands/anonymize-account.handler.js';
import { CreateAccountFromIdentityHandler } from './application/commands/create-account-from-identity.handler.js';
import { DeleteProfilePhotoHandler } from './application/commands/delete-profile-photo.handler.js';
import { UpdateMyProfileHandler } from './application/commands/update-my-profile.handler.js';
import { UploadProfilePhotoHandler } from './application/commands/upload-profile-photo.handler.js';
import { UpdateAccountIdentityHandler } from './application/event-handlers/identity-account.handlers.js';
import { GetAccountByIdHandler } from './application/queries/get-account-by-id.handler.js';
import { GetMyProfileHandler } from './application/queries/get-my-profile.handler.js';
import { GetProfilePhotoHandler } from './application/queries/get-profile-photo.handler.js';
import { ListAccountsHandler } from './application/queries/list-accounts.handler.js';
import { AccountRepository } from './domain/repositories/account.repository.js';
import { InboxService } from './infrastructure/messaging/inbox.service.js';
import { AccountOrmEntity } from './infrastructure/persistence/entities/account.orm-entity.js';
import { InboxMessageOrmEntity } from './infrastructure/persistence/entities/inbox-message.orm-entity.js';
import { AccountMapper } from './infrastructure/persistence/mappers/account.mapper.js';
import { PgAccountRepository } from './infrastructure/persistence/repositories/pg-account.repository.js';
import { S3PhotoStorage } from './infrastructure/storage/s3-photo.storage.js';
import { SharpImageProcessor } from './infrastructure/storage/sharp-image.processor.js';
import { ImageProcessor } from './application/ports/image-processor.port.js';
import { PhotoStorage } from './application/ports/photo-storage.port.js';
import { IdentityEventsConsumer } from './presentation/messaging/identity-events.consumer.js';
import { AccountsAdminController } from './presentation/http/accounts-admin.controller.js';
import { AccountsController } from './presentation/http/accounts.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([AccountOrmEntity, InboxMessageOrmEntity]),
  ],
  controllers: [AccountsController, AccountsAdminController],
  providers: [
    ProfilesFacade,
    AccountMapper,
    { provide: AccountRepository, useClass: PgAccountRepository },
    { provide: PhotoStorage, useClass: S3PhotoStorage },
    { provide: ImageProcessor, useClass: SharpImageProcessor },
    CreateAccountFromIdentityHandler,
    UpdateMyProfileHandler,
    UploadProfilePhotoHandler,
    DeleteProfilePhotoHandler,
    AnonymizeAccountHandler,
    UpdateAccountIdentityHandler,
    GetMyProfileHandler,
    GetAccountByIdHandler,
    GetProfilePhotoHandler,
    ListAccountsHandler,
    InboxService,
    IdentityEventsConsumer,
  ],
  exports: [ProfilesFacade],
})
export class ProfilesModule {}
