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
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import type { Response } from 'express';
import type { AuthenticatedUser } from '../auth/authenticated-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import { ApiException } from '../common/errors/api-exception.js';
import { Role } from './account.enums.js';
import { toAccountListItem, toAccountResponse } from './account.mapper.js';
import { AccountsAdminService } from './accounts-admin.service.js';
import { AccountsService } from './accounts.service.js';
import { ListAccountsQueryDto } from './dto/list-accounts-query.dto.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';
import { AccountPhotosService } from './photos/account-photos.service.js';
import { PhotoUploadInterceptor } from './photos/photo-upload.interceptor.js';

// Vérifie que {id} est un UUID ; sinon renvoie notre erreur 400 au format de la spécification
const parseAccountId = () =>
  new ParseUUIDPipe({
    exceptionFactory: () =>
      new ApiException(400, 'VALIDATION_FAILED', 'Invalid account id', [
        { field: 'id', code: 'INVALID_FORMAT' },
      ]),
  });

@Controller('accounts')
export class AccountsController {
  constructor(
    private readonly accounts: AccountsService,
    private readonly photos: AccountPhotosService,
    private readonly admin: AccountsAdminService,
  ) {}

  // ---------- Administration ----------

  @Get()
  @Roles(Role.ADMIN)
  async list(@Query() query: ListAccountsQueryDto) {
    const { items, page } = await this.admin.list(query);
    return { items: items.map(toAccountListItem), page };
  }

  // ---------- Profil de l'utilisateur connecté ----------
  // ATTENTION : les routes « me » doivent rester AVANT « :id », sinon « me » serait pris pour un identifiant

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

  // ---------- Un compte précis ----------

  @Get(':id')
  @Roles(Role.ADMIN)
  async getById(@Param('id', parseAccountId()) id: string) {
    return toAccountResponse(await this.admin.getById(id));
  }

  @Get(':id/photo')
  async getPhoto(
    @Param('id', parseAccountId()) id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const photo = await this.photos.read(id);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    return new StreamableFile(photo.body, { type: photo.contentType });
  }
}