import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
  VersionColumn,
} from 'typeorm';
import { AccountStatus } from '../../../domain/model/account-status.enum.js';

@Entity({ name: 'accounts', schema: 'accounts_profiles' })
export class AccountOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'first_name', type: 'varchar', length: 50, nullable: true })
  firstName: string | null;

  @Column({ name: 'last_name', type: 'varchar', length: 50, nullable: true })
  lastName: string | null;

  @Column({ type: 'varchar', length: 5, default: 'fr' })
  locale: string;

  @Column({
    name: 'photo_object_key',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  photoKey: string | null;

  @Column({ name: 'photo_updated_at', type: 'timestamptz', nullable: true })
  photoUpdatedAt: Date | null;

  @Column({ type: 'varchar', length: 10 })
  role: string;

  @Column({ type: 'varchar', length: 25 })
  status: AccountStatus;

  @Column({ name: 'identity_synced_at', type: 'timestamptz' })
  identitySyncedAt: Date;

  @Column({ name: 'anonymized_at', type: 'timestamptz', nullable: true })
  deletedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @VersionColumn()
  version: number;
}
