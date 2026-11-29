package com.tutore.identity.credentials.infrastructure.persistence;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IdentitySpringDataRepository extends JpaRepository<IdentityJpaEntity, UUID> {

    Optional<IdentityJpaEntity> findByEmail(String email);

    boolean existsByEmail(String email);
}