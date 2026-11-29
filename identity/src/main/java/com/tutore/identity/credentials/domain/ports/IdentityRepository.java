package com.tutore.identity.credentials.domain.ports;

import com.tutore.identity.credentials.domain.model.EmailAddress;
import com.tutore.identity.credentials.domain.model.Identity;
import java.util.Optional;
import java.util.UUID;

public interface IdentityRepository {

    Identity save(Identity identity);

    Optional<Identity> findById(UUID id);

    Optional<Identity> findByEmail(EmailAddress email);

    boolean existsByEmail(EmailAddress email);
}