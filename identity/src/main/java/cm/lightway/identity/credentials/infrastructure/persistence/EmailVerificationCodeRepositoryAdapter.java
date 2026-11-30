package cm.lightway.identity.credentials.infrastructure.persistence;

import cm.lightway.identity.credentials.domain.model.EmailVerificationCode;
import cm.lightway.identity.credentials.domain.repositories.EmailVerificationCodeRepository;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class EmailVerificationCodeRepositoryAdapter implements EmailVerificationCodeRepository {

    private final JpaEmailVerificationCodeRepository jpa;

    EmailVerificationCodeRepositoryAdapter(JpaEmailVerificationCodeRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public EmailVerificationCode save(EmailVerificationCode code) {
        return EmailVerificationCodeMapper.toDomain(jpa.save(EmailVerificationCodeMapper.toEntity(code)));
    }

    @Override
    public Optional<EmailVerificationCode> findLatestByIdentityId(UUID identityId) {
        return jpa.findFirstByIdentityIdOrderByIssuedAtDesc(identityId).map(EmailVerificationCodeMapper::toDomain);
    }

    @Override
    public long countIssuedSince(UUID identityId, Instant since) {
        return jpa.countByIdentityIdAndIssuedAtGreaterThanEqual(identityId, since);
    }
}
