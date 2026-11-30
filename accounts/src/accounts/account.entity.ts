import {
  Column,CreateDateColumn,Entity,PrimaryColumn,UpdateDateColumn,VersionColumn,
} from 'typeorm';

@Entity({ name: 'accounts', schema: 'accounts_profiles' })
export class Account {
  // Même identifiant que l'identité : il vient d'Identité et accès, on ne le génère pas ici.
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'first_name', type: 'varchar', length: 50, nullable: true })
  firstName: string | null;

  @Column({ name: 'last_name', type: 'varchar', length: 50, nullable: true })
  lastName: string | null;

  @Column({ type: 'varchar', length: 5, default: 'fr' })
  locale: string;

  @Column({ name: 'photo_object_key', type: 'varchar', length: 255, nullable: true })
  photoObjectKey: string | null;

  @Column({ name: 'photo_updated_at', type: 'timestamptz', nullable: true })
  photoUpdatedAt: Date | null;

  // Copie du rôle et du statut d'Identité et accès (DRIVER/ADMIN, ACTIVE/SUSPENDED...).
  @Column({ type: 'varchar', length: 10 })
  role: string;

  @Column({ type: 'varchar', length: 25 })
  status: string;

  // occurredAt du dernier événement appliqué : sert à ignorer les événements trop anciens.
  @Column({ name: 'identity_synced_at', type: 'timestamptz' })
  identitySyncedAt: Date;

  @Column({ name: 'anonymized_at', type: 'timestamptz', nullable: true })
  anonymizedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  // TypeORM l'incrémente à chaque modification (sert à l'ETag / If-Match de l'étape 4).
  @VersionColumn()
  version: number;
}