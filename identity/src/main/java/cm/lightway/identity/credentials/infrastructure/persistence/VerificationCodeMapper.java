package cm.lightway.identity.credentials.infrastructure.persistence;

import cm.lightway.identity.credentials.domain.model.PhoneNumber;
import cm.lightway.identity.credentials.domain.model.VerificationCode;

final class VerificationCodeMapper {

    private VerificationCodeMapper() {}

    static VerificationCode toDomain(VerificationCodeEntity e) {
        return VerificationCode.reconstitute(e.id, PhoneNumber.of(e.phoneNumber), e.codeHash, e.issuedAt, e.expiresAt,
                e.attempts, e.consumedAt, e.version);
    }

    static VerificationCodeEntity toEntity(VerificationCode code) {
        VerificationCodeEntity e = new VerificationCodeEntity();
        e.id = code.id();
        e.phoneNumber = code.phoneNumber().value();
        e.codeHash = code.codeHash();
        e.issuedAt = code.issuedAt();
        e.expiresAt = code.expiresAt();
        e.attempts = code.attempts();
        e.consumedAt = code.consumedAt();
        e.version = code.version();
        return e;
    }
}
