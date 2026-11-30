package cm.lightway.identity.credentials.infrastructure.persistence;

import cm.lightway.identity.credentials.domain.model.EmailVerificationCode;

final class EmailVerificationCodeMapper {

    private EmailVerificationCodeMapper() {}

    static EmailVerificationCode toDomain(EmailVerificationCodeEntity e) {
        return EmailVerificationCode.reconstitute(e.id, e.identityId, e.codeHash, e.issuedAt, e.expiresAt, e.attempts,
                e.consumedAt, e.version);
    }

    static EmailVerificationCodeEntity toEntity(EmailVerificationCode code) {
        EmailVerificationCodeEntity e = new EmailVerificationCodeEntity();
        e.id = code.id();
        e.identityId = code.identityId();
        e.codeHash = code.codeHash();
        e.issuedAt = code.issuedAt();
        e.expiresAt = code.expiresAt();
        e.attempts = code.attempts();
        e.consumedAt = code.consumedAt();
        e.version = code.version();
        return e;
    }
}
