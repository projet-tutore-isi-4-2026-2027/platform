package cm.lightway.identity.credentials.domain.repositories;

import cm.lightway.identity.credentials.domain.model.EmailVerificationCode;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface EmailVerificationCodeRepository {
    EmailVerificationCode save(EmailVerificationCode code);
    Optional<EmailVerificationCode> findLatestByIdentityId(UUID identityId);
    long countIssuedSince(UUID identityId, Instant since);
}
