export abstract class DomainException extends Error {
  protected constructor(message: string) {
    super(message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class BusinessRuleViolation extends DomainException {
  constructor(message: string) {
    super(message);
  }
}

export class AggregateNotFound extends DomainException {
  constructor(message: string) {
    super(message);
  }
}

export class ConcurrencyConflict extends DomainException {
  constructor(message: string) {
    super(message);
  }
}
