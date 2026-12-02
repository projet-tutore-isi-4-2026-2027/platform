import {
  AggregateNotFound,
  BusinessRuleViolation,
  ConcurrencyConflict,
} from '../../../shared/domain/domain.exception.js';

export class AccountNotFoundException extends AggregateNotFound {
  constructor(accountId: string) {
    super(`Account ${accountId} was not found`);
  }
}

export class AccountVersionConflictException extends ConcurrencyConflict {
  constructor(accountId: string) {
    super(`Account ${accountId} was modified in the meantime`);
  }
}

export class AccountNotModifiableException extends BusinessRuleViolation {
  constructor(accountId: string) {
    super(`Account ${accountId} can no longer be edited`);
  }
}
