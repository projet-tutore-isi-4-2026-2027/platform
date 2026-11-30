package cm.lightway.identity.credentials.domain.repositories;

import cm.lightway.identity.credentials.domain.model.Identity;
import cm.lightway.identity.credentials.domain.model.LoginMethod;
import java.util.Optional;
import java.util.UUID;

public interface IdentityRepository {
    Optional<Identity> findByLogin(LoginMethod method, String identifier);
    Optional<Identity> findById(UUID id);
    /** Saves and returns the aggregate with its database-generated id (UUID v7). */
    Identity save(Identity identity);
}
