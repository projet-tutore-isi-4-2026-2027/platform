import type { DomainEvent } from './domain-event.interface.js';
import { EntityBase } from './entity.base.js';

export abstract class AggregateRootBase<TId extends string = string> extends EntityBase<TId> {
  private readonly domainEvents: DomainEvent[] = [];

  protected addDomainEvent(event: DomainEvent): void {
    this.domainEvents.push(event);
  }

  pullDomainEvents(): DomainEvent[] {
    const events = [...this.domainEvents];
    this.domainEvents.length = 0;
    return events;
  }
}
