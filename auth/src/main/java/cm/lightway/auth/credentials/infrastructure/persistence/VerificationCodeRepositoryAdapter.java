package cm.lightway.auth.credentials.infrastructure.persistence;

import cm.lightway.auth.credentials.domain.model.PhoneNumber;
import cm.lightway.auth.credentials.domain.model.VerificationCode;
import cm.lightway.auth.credentials.domain.repositories.VerificationCodeRepository;
import java.time.Instant;
import java.util.Optional;
import org.springframework.stereotype.Component;

@Component
public class VerificationCodeRepositoryAdapter implements VerificationCodeRepository {

    private final JpaVerificationCodeRepository jpa;

    VerificationCodeRepositoryAdapter(JpaVerificationCodeRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public VerificationCode save(VerificationCode code) {
        return VerificationCodeMapper.toDomain(jpa.save(VerificationCodeMapper.toEntity(code)));
    }

    @Override
    public Optional<VerificationCode> findLatestByPhone(PhoneNumber phoneNumber) {
        return jpa.findFirstByPhoneNumberOrderByIssuedAtDesc(phoneNumber.value()).map(VerificationCodeMapper::toDomain);
    }

    @Override
    public long countIssuedSince(PhoneNumber phoneNumber, Instant since) {
        return jpa.countByPhoneNumberAndIssuedAtGreaterThanEqual(phoneNumber.value(), since);
    }
}
