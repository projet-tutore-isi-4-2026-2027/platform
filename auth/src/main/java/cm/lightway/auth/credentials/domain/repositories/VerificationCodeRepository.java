package cm.lightway.auth.credentials.domain.repositories;

import cm.lightway.auth.credentials.domain.model.PhoneNumber;
import cm.lightway.auth.credentials.domain.model.VerificationCode;
import java.time.Instant;
import java.util.Optional;

public interface VerificationCodeRepository {
    VerificationCode save(VerificationCode code);
    Optional<VerificationCode> findLatestByPhone(PhoneNumber phoneNumber);
    long countIssuedSince(PhoneNumber phoneNumber, Instant since);
}
