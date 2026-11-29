package com.tutore.identity.credentials.infrastructure.persistence;

import com.tutore.identity.credentials.domain.ports.VerificationTokenStore;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class JpaVerificationTokenStoreAdapter implements VerificationTokenStore {

    private final VerificationTokenSpringDataRepository repository;
    private final SecureRandom secureRandom = new SecureRandom();

    public JpaVerificationTokenStoreAdapter(VerificationTokenSpringDataRepository repository) {
        this.repository = Objects.requireNonNull(repository);
    }

    @Override
    @Transactional
    public String createToken(UUID identityId, TokenPurpose purpose, Instant expiresAt) {
        byte[] randomBytes = new byte[32];
        secureRandom.nextBytes(randomBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);

        VerificationTokenJpaEntity entity = new VerificationTokenJpaEntity();
        entity.setTokenHash(sha256Hex(rawToken));
        entity.setIdentityId(identityId);
        entity.setPurpose(purpose);
        entity.setExpiresAt(expiresAt);
        entity.setConsumed(false);
        repository.save(entity);

        return rawToken;
    }

    @Override
    @Transactional
    public Optional<UUID> consumeToken(String rawToken, TokenPurpose purpose, Instant now) {
        String hash = sha256Hex(rawToken);
        return repository.findByTokenHashAndPurpose(hash, purpose)
                .filter(entry -> !entry.isConsumed())
                .filter(entry -> now.isBefore(entry.getExpiresAt()))
                .map(entry -> {
                    entry.setConsumed(true);
                    repository.save(entry);
                    return entry.getIdentityId();
                });
    }

    private String sha256Hex(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to hash token", ex);
        }
    }
}