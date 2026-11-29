package cm.lightway.identity.credentials.infrastructure.persistence;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface JpaEmailVerificationCodeRepository extends JpaRepository<EmailVerificationCodeEntity, UUID> {

    Optional<EmailVerificationCodeEntity> findFirstByIdentityIdOrderByIssuedAtDesc(UUID identityId);

    long countByIdentityIdAndIssuedAtGreaterThanEqual(UUID identityId, Instant since);
}
