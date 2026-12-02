import { Controller, Get, Param, Query } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import {
  AccountListItemDto,
  AccountProfileDto,
} from '../../api/dto/account-profile.dto.js';
import { GetAccountByIdQuery } from '../../application/queries/get-account-by-id.query.js';
import {
  ListAccountsQuery,
  type ListAccountsResult,
} from '../../application/queries/list-accounts.query.js';
import type { Account } from '../../domain/model/account.aggregate.js';
import { Role } from '../../domain/model/role.enum.js';
import { Roles } from '../../../shared/presentation/security/roles.decorator.js';
import { accountIdPipe } from './account-id.pipe.js';
import { ListAccountsQueryDto } from './dto/list-accounts-query.dto.js';

@Controller('accounts')
@Roles(Role.ADMIN)
export class AccountsAdminController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  async listAccounts(@Query() query: ListAccountsQueryDto) {
    const [sortField, sortDirection] = (query.sort ?? 'createdAt,desc').split(
      ',',
    );
    const result = await this.queryBus.execute<
      ListAccountsQuery,
      ListAccountsResult
    >(
      new ListAccountsQuery(
        query.page ?? 1,
        query.size ?? 20,
        query.status,
        query.role,
        query.search,
        sortField === 'lastName' ? 'lastName' : 'createdAt',
        sortDirection === 'asc' ? 'asc' : 'desc',
      ),
    );

    return {
      items: result.items.map((account) => new AccountListItemDto(account)),
      page: result.page,
    };
  }

  @Get(':id')
  async getAccountById(
    @Param('id', accountIdPipe()) id: string,
  ): Promise<AccountProfileDto> {
    const account = await this.queryBus.execute<GetAccountByIdQuery, Account>(
      new GetAccountByIdQuery(id),
    );
    return new AccountProfileDto(account);
  }
}
