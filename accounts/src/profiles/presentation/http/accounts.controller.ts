import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Put,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import type { Response } from 'express';
import { CreateAccountFromIdentityCommand } from '../../application/commands/create-account-from-identity.command.js';
import { DeleteProfilePhotoCommand } from '../../application/commands/delete-profile-photo.command.js';
import { UpdateMyProfileCommand } from '../../application/commands/update-my-profile.command.js';
import { UploadProfilePhotoCommand } from '../../application/commands/upload-profile-photo.command.js';
import { GetMyProfileQuery } from '../../application/queries/get-my-profile.query.js';
import { GetProfilePhotoQuery } from '../../application/queries/get-profile-photo.query.js';
import type { Account } from '../../domain/model/account.aggregate.js';
import { AccountProfileDto } from '../../api/dto/account-profile.dto.js';
import type { AuthenticatedUser } from '../../../shared/presentation/security/authenticated-user.interface.js';
import { CurrentUser } from '../../../shared/presentation/security/current-user.decorator.js';
import { parseIfMatchVersion } from './if-match.version.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';
import { PhotoUploadInterceptor } from './interceptors/photo-upload.interceptor.js';
import { accountIdPipe } from './account-id.pipe.js';

@Controller('accounts')
export class AccountsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get('me')
  async getMyProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AccountProfileDto> {
    const account = await this.commandBus.execute<
      CreateAccountFromIdentityCommand,
      Account
    >(new CreateAccountFromIdentityCommand(user.userId, user.role));
    response.setHeader('ETag', `"${account.version}"`);
    return new AccountProfileDto(
      await this.queryBus.execute<GetMyProfileQuery, Account>(
        new GetMyProfileQuery(user.userId),
      ),
    );
  }

  @Patch('me')
  async updateMyProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateAccountDto,
    @Headers('if-match') ifMatch: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AccountProfileDto> {
    const account = await this.commandBus.execute<
      UpdateMyProfileCommand,
      Account
    >(
      new UpdateMyProfileCommand(
        user.userId,
        user.role,
        dto,
        parseIfMatchVersion(ifMatch),
      ),
    );
    response.setHeader('ETag', `"${account.version}"`);
    return new AccountProfileDto(account);
  }

  @Put('me/photo')
  @UseInterceptors(PhotoUploadInterceptor)
  async uploadProfilePhoto(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AccountProfileDto> {
    const account = await this.commandBus.execute<
      UploadProfilePhotoCommand,
      Account
    >(
      new UploadProfilePhotoCommand(
        user.userId,
        user.role,
        file?.buffer,
        file?.size,
      ),
    );
    response.setHeader('ETag', `"${account.version}"`);
    return new AccountProfileDto(account);
  }

  @Delete('me/photo')
  async deleteProfilePhoto(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AccountProfileDto> {
    const account = await this.commandBus.execute<
      DeleteProfilePhotoCommand,
      Account
    >(new DeleteProfilePhotoCommand(user.userId, user.role));
    response.setHeader('ETag', `"${account.version}"`);
    return new AccountProfileDto(account);
  }

  @Get(':id/photo')
  async getProfilePhoto(
    @Param('id', accountIdPipe()) id: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const photo = await this.queryBus.execute(new GetProfilePhotoQuery(id));
    response.setHeader('Cache-Control', 'private, max-age=86400');
    return new StreamableFile(photo.body, { type: photo.contentType });
  }
}
