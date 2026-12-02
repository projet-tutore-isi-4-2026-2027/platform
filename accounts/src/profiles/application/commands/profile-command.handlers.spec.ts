import { AccountVersionConflictException } from '../../domain/exceptions/account.exceptions.js';
import { Account } from '../../domain/model/account.aggregate.js';
import { AccountStatus } from '../../domain/model/account-status.enum.js';
import type { AccountRepository } from '../../domain/repositories/account.repository.js';
import type { ImageProcessor } from '../ports/image-processor.port.js';
import type { PhotoStorage } from '../ports/photo-storage.port.js';
import { CreateAccountFromIdentityHandler } from './create-account-from-identity.handler.js';
import { CreateAccountFromIdentityCommand } from './create-account-from-identity.command.js';
import { UploadProfilePhotoHandler } from './upload-profile-photo.handler.js';
import { UploadProfilePhotoCommand } from './upload-profile-photo.command.js';
import { UpdateMyProfileHandler } from './update-my-profile.handler.js';
import { UpdateMyProfileCommand } from './update-my-profile.command.js';

const state = {
  id: 'a7b5beca-6920-44bf-b5cb-e515caf4c8db',
  status: AccountStatus.ACTIVE,
  version: 3,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  deletedAt: null,
  firstName: null,
  lastName: null,
  locale: 'fr',
  role: 'DRIVER',
  photoKey: null,
  photoUpdatedAt: null,
  identitySyncedAt: new Date(0),
};

describe('Profile command handlers', () => {
  it('does not recreate or rewrite an existing account on identity registration', async () => {
    const account = Account.reconstitute(state);
    const save = vi.fn();
    const accounts = {
      existsById: vi.fn().mockResolvedValue(true),
      findById: vi.fn().mockResolvedValue(account),
      save,
    } as unknown as AccountRepository;
    const handler = new CreateAccountFromIdentityHandler(accounts);

    await expect(
      handler.execute(
        new CreateAccountFromIdentityCommand(
          account.id,
          'ADMIN',
          'en',
          new Date('2026-02-01T00:00:00.000Z'),
        ),
      ),
    ).resolves.toBe(account);
    expect(save).not.toHaveBeenCalled();
  });

  it('enforces the expected profile version through the aggregate', async () => {
    const account = Account.reconstitute(state);
    const save = vi.fn();
    const accounts = {
      existsById: vi.fn().mockResolvedValue(true),
      findById: vi.fn().mockResolvedValue(account),
      save,
    } as unknown as AccountRepository;
    const handler = new UpdateMyProfileHandler(accounts);

    await expect(
      handler.execute(
        new UpdateMyProfileCommand(
          account.id,
          'DRIVER',
          { firstName: 'Ada' },
          account.version - 1,
        ),
      ),
    ).rejects.toBeInstanceOf(AccountVersionConflictException);
    expect(save).not.toHaveBeenCalled();
  });

  it('saves profile changes when the optimistic version matches', async () => {
    const account = Account.reconstitute(state);
    const save = vi.fn().mockResolvedValue(account);
    const accounts = {
      existsById: vi.fn().mockResolvedValue(true),
      findById: vi.fn().mockResolvedValue(account),
      save,
    } as unknown as AccountRepository;
    const handler = new UpdateMyProfileHandler(accounts);

    await handler.execute(
      new UpdateMyProfileCommand(
        account.id,
        'DRIVER',
        { firstName: 'Ada' },
        account.version,
      ),
    );

    expect(account.firstName).toBe('Ada');
    expect(save).toHaveBeenCalledWith(account);
  });

  it('processes and stores an uploaded photo before attaching its key', async () => {
    const account = Account.reconstitute(state);
    const save = vi.fn().mockResolvedValue(account);
    const accounts = {
      existsById: vi.fn().mockResolvedValue(true),
      findById: vi.fn().mockResolvedValue(account),
      save,
    } as unknown as AccountRepository;
    const toAvatar = vi.fn().mockResolvedValue(Buffer.from('jpeg-data'));
    const put = vi.fn().mockResolvedValue(undefined);
    const storage = {
      put,
      get: vi.fn(),
      delete: vi.fn(),
    } as unknown as PhotoStorage;
    const images = { toAvatar } as unknown as ImageProcessor;
    const config = {
      get: () => '5242880',
    } as unknown as import('@nestjs/config').ConfigService;
    const handler = new UploadProfilePhotoHandler(
      accounts,
      images,
      storage,
      config,
    );
    const source = Buffer.from('source-image');

    await handler.execute(
      new UploadProfilePhotoCommand(
        account.id,
        account.role,
        source,
        source.length,
      ),
    );

    expect(toAvatar).toHaveBeenCalledWith(source);
    expect(put).toHaveBeenCalledWith(
      expect.stringMatching(`^accounts/${account.id}/photo-\\d+\\.jpg$`),
      Buffer.from('jpeg-data'),
      'image/jpeg',
    );
    expect(account.photoKey).toMatch(
      new RegExp(`^accounts/${account.id}/photo-\\d+\\.jpg$`),
    );
    expect(save).toHaveBeenCalledWith(account);
  });
});
