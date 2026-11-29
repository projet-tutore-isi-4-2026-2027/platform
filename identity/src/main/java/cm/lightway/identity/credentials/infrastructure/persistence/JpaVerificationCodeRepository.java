package cm.lightway.identity.credentials.infrastructure.persistence;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface JpaVerificationCodeRepository extends JpaRepository<VerificationCodeEntity, UUID> {

    Optional<VerificationCodeEntity> findFirstByPhoneNumberOrderByIssuedAtDesc(String phoneNumber);

    long countByPhoneNumberAndIssuedAtGreaterThanEqual(String phoneNumber, Instant since);
}
