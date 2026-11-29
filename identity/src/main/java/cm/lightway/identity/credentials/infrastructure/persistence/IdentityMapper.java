package cm.lightway.identity.credentials.infrastructure.persistence;

import cm.lightway.identity.credentials.domain.model.Credential;
import cm.lightway.identity.credentials.domain.model.Identity;
import java.util.List;

final class IdentityMapper {

    private IdentityMapper() {}

    static Identity toDomain(IdentityEntity entity) {
        List<Credential> credentials = entity.credentials.stream()
                .map(c -> Credential.reconstitute(c.id, c.method, c.identifier, c.passwordHash, c.verifiedAt,
                        c.failedAttempts, c.lockedUntil))
                .toList();
        return Identity.reconstitute(entity.id, entity.role, entity.status, credentials, entity.version);
    }

    /** Full copy including id and version: Spring Data then persists (new) or merges with the optimistic lock (existing). */
    static IdentityEntity toEntity(Identity identity) {
        IdentityEntity entity = new IdentityEntity();
        entity.id = identity.id();
        entity.role = identity.role();
        entity.status = identity.status();
        entity.version = identity.version();
        for (Credential credential : identity.credentials()) {
            CredentialEntity child = new CredentialEntity();
            child.id = credential.id();
            child.identity = entity;
            child.method = credential.method();
            child.identifier = credential.identifier();
            child.passwordHash = credential.passwordHash();
            child.verifiedAt = credential.verifiedAt();
            child.failedAttempts = credential.failedAttempts();
            child.lockedUntil = credential.lockedUntil();
            entity.credentials.add(child);
        }
        return entity;
    }
}
