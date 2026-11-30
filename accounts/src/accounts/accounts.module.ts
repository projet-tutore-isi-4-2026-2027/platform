import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from './account.entity.js';
import { AccountsAdminService } from './accounts-admin.service.js';
import { AccountsController } from './accounts.controller.js';
import { AccountsService } from './accounts.service.js';
import { AccountPhotosService } from './photos/account-photos.service.js';
import { ImageProcessor } from './photos/image-processor.port.js';
import { PhotoStorage } from './photos/photo-storage.port.js';
import { S3PhotoStorage } from './photos/s3-photo-storage.js';
import { SharpImageProcessor } from './photos/sharp-image-processor.js';

@Module({
  imports: [TypeOrmModule.forFeature([Account])],
  controllers: [AccountsController],
  providers: [
    AccountsService,
    AccountsAdminService,
    AccountPhotosService,
    { provide: PhotoStorage, useClass: S3PhotoStorage },
    { provide: ImageProcessor, useClass: SharpImageProcessor },
  ],
    exports: [PhotoStorage],
})
export class AccountsModule {}