import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Patch,
  Put,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import type { Response } from 'express';
import type { AuthenticatedUser } from '../auth/authenticated-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { ApiException } from '../common/errors/api-exception.js';
import { toAccountResponse } from './account.mapper.js';
import { AccountsService } from './accounts.service.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';
import { AccountPhotosService } from './photos/account-photos.service.js';
import { PhotoUploadInterceptor } from './photos/photo-upload.interceptor.js';

@Controller('accounts')
export class AccountsController {
  constructor(
    private readonly accounts: AccountsService,
    private readonly photos: AccountPhotosService,
  ) {}

  @Get('me')
  async getMe(@CurrentUser() user: AuthenticatedUser, @Res({ passthrough: true }) res: Response) {
    const account = await this.accounts.getOrCreate(user);
    res.setHeader('ETag', `"${account.version}"`);
    return toAccountResponse(account);
  }

  @Patch('me')
  async updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateAccountDto,
    @Headers('if-match') ifMatch: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const account = await this.accounts.updateProfile(user, dto, ifMatch);
    res.setHeader('ETag', `"${account.version}"`);
    return toAccountResponse(account);
  }

  @Put('me/photo')
  @UseInterceptors(PhotoUploadInterceptor)
  async uploadPhoto(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const account = await this.photos.upload(user, file);
    res.setHeader('ETag', `"${account.version}"`);
    return toAccountResponse(account);
  }

  @Delete('me/photo')
  async deletePhoto(@CurrentUser() user: AuthenticatedUser, @Res({ passthrough: true }) res: Response) {
    const account = await this.photos.remove(user);
    res.setHeader('ETag', `"${account.version}"`);
    return toAccountResponse(account);
  }

  @Get(':id/photo')
  async getPhoto(
    @Param(
      'id',
      new ParseUUIDPipe({
        exceptionFactory: () =>
          new ApiException(400, 'VALIDATION_FAILED', 'Invalid account id', [
            { field: 'id', code: 'INVALID_FORMAT' },
          ]),
      }),
    )
    id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const photo = await this.photos.read(id);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    return new StreamableFile(photo.body, { type: photo.contentType });
  }
}