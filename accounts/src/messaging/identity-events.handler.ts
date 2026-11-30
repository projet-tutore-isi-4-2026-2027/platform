import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Account } from '../accounts/account.entity.js';
import { AccountStatus, Role } from '../accounts/account.enums.js';
import { PhotoStorage } from '../accounts/photos/photo-storage.port.js';
import { IdentityEvent } from './identity-events.js';
import { InboxMessage } from './inbox-message.entity.js';

const NEVER_SYNCED = new Date(0);

@Injectable()
export class IdentityEventsHandler {
  private readonly logger = new Logger(IdentityEventsHandler.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly storage: PhotoStorage,
  ) {}

  async handle(event: IdentityEvent): Promise<void> {
    // Tout se passe dans UNE transaction : soit tout est enregistré, soit rien (et le message sera réessayé)
    await this.dataSource.transaction(async (em) => {
      // 1. Inbox : si l'identifiant est déjà là, le message a déjà été traité
      const inserted = await em
        .createQueryBuilder()
        .insert()
        .into(InboxMessage)
        .values({ eventId: event.eventId, eventType: event.eventType, receivedAt: new Date() })
        .orIgnore()
        .returning('event_id')
        .execute();
      if (inserted.raw.length === 0) {
        this.logger.log(`Événement ${event.eventId} déjà traité : ignoré`);
        return;
      }

      // 2. S'assurer que le compte existe, puis le verrouiller pendant la transaction
      const userId = event.payload.userId;
      await em
        .createQueryBuilder()
        .insert()
        .into(Account)
        .values({ id: userId, role: Role.DRIVER, status: AccountStatus.ACTIVE, identitySyncedAt: NEVER_SYNCED })
        .orIgnore()
        .execute();
      const account = await em.findOneOrFail(Account, {
        where: { id: userId },
        lock: { mode: 'pessimistic_write' },
      });

      // 3. Appliquer l'événement et enregistrer
      await this.apply(account, event);
      await em.save(Account, account);

      // 4. Marquer le message comme traité
      await em.update(InboxMessage, { eventId: event.eventId }, { processedAt: new Date() });
    });
  }

  private async apply(account: Account, event: IdentityEvent): Promise<void> {
    // Un événement plus ancien que le dernier appliqué est ignoré (sauf la suppression, voir plus bas)
    const isDeletion = event.eventType === 'identity.user.deleted';
    if (!isDeletion && event.occurredAt < account.identitySyncedAt) {
      this.logger.log(`Événement ${event.eventId} périmé pour le compte ${account.id} : ignoré`);
      return;
    }

    switch (event.eventType) {
      case 'identity.user.registered':
        account.role = event.payload.role;
        account.locale = event.payload.locale;
        break;
      case 'identity.user.suspended':
        account.status = AccountStatus.SUSPENDED;
        break;
      case 'identity.user.reactivated':
      case 'identity.user.deletion-cancelled':
        account.status = AccountStatus.ACTIVE;
        break;
      case 'identity.user.role-changed':
        account.role = event.payload.role;
        break;
      case 'identity.user.deletion-requested':
        account.status = AccountStatus.PENDING_DELETION;
        break;
      case 'identity.user.deleted':
        await this.anonymize(account);
        break;
    }

    if (event.occurredAt > account.identitySyncedAt) {
      account.identitySyncedAt = event.occurredAt;
    }
  }

  // Anonymisation du profil (spécification 7.3)
  private async anonymize(account: Account): Promise<void> {
    if (account.status === AccountStatus.DELETED) return; // déjà fait

    // La photo est effacée AVANT l'enregistrement en base : si l'effacement échoue, la transaction est annulée
    // et le message sera réessayé (effacer deux fois la même photo ne pose aucun problème)
    if (account.photoObjectKey) {
      await this.storage.delete(account.photoObjectKey);
    }

    account.firstName = 'Utilisateur';
    account.lastName = 'supprimé';
    account.photoObjectKey = null;
    account.photoUpdatedAt = null;
    account.status = AccountStatus.DELETED;
    account.anonymizedAt = new Date();
  }
}