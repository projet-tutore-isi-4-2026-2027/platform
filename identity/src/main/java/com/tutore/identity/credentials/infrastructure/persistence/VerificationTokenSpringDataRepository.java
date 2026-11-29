package com.tutore.identity.credentials.infrastructure.persistence;

import com.tutore.identity.credentials.domain.ports.VerificationTokenStore.TokenPurpose;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VerificationTokenSpringDataRepository extends JpaRepository<VerificationTokenJpaEntity, String> {

    Optional<VerificationTokenJpaEntity> findByTokenHashAndPurpose(String tokenHash, TokenPurpose purpose);
}