package com.tutore.identity.sessions.infrastructure.token;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.JWSSigner;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.tutore.identity.credentials.domain.model.EmailAddress;
import com.tutore.identity.credentials.domain.model.Role;
import com.tutore.identity.sessions.domain.ports.TokenIssuer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.HexFormat;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class RsaJwtTokenIssuerAdapter implements TokenIssuer {

    private final RSAKey rsaKey;
    private final JWSSigner signer;
    private final String issuer;
    private final long accessTokenTtlSeconds;
    private final long refreshTokenTtlSeconds;
    private final SecureRandom secureRandom = new SecureRandom();

    public RsaJwtTokenIssuerAdapter(
            @Value("${app.security.jwt.issuer:lightway-identity}") String issuer,
            @Value("${app.security.jwt.access-token-ttl-seconds:900}") long accessTokenTtlSeconds,
            @Value("${app.security.jwt.refresh-token-ttl-seconds:5184000}") long refreshTokenTtlSeconds
    ) {
        this.issuer = issuer;
        this.accessTokenTtlSeconds = accessTokenTtlSeconds;
        this.refreshTokenTtlSeconds = refreshTokenTtlSeconds;
        try {
            this.rsaKey = new RSAKeyGenerator(2048)
                    .keyID(UUID.randomUUID().toString())
                    .generate();
            this.signer = new RSASSASigner(this.rsaKey);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to initialize RSA signing key", ex);
        }
    }

    @Override
    public IssuedAccessToken issueAccessToken(
            UUID identityId,
            UUID sessionId,
            EmailAddress email,
            Role role,
            Instant now
    ) {
        Instant expiresAt = now.plusSeconds(accessTokenTtlSeconds);
        try {
            JWTClaimsSet claims = new JWTClaimsSet.Builder()
                    .issuer(issuer)
                    .subject(identityId.toString())
                    .jwtID(UUID.randomUUID().toString())
                    .issueTime(Date.from(now))
                    .expirationTime(Date.from(expiresAt))
                    .claim("sid", sessionId.toString())
                    .claim("email", email.value())
                    .claim("role", role.name())
                    .build();

            SignedJWT signedJWT = new SignedJWT(
                    new JWSHeader.Builder(JWSAlgorithm.RS256)
                            .keyID(rsaKey.getKeyID())
                            .build(),
                    claims
            );
            signedJWT.sign(signer);
            return new IssuedAccessToken(signedJWT.serialize(), expiresAt);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to sign JWT access token", ex);
        }
    }

    @Override
    public IssuedRefreshToken issueRefreshToken(Instant now) {
        byte[] randomBytes = new byte[32];
        secureRandom.nextBytes(randomBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
        Instant expiresAt = now.plusSeconds(refreshTokenTtlSeconds);
        return new IssuedRefreshToken(rawToken, hashRefreshToken(rawToken), expiresAt);
    }

    @Override
    public String hashRefreshToken(String rawRefreshToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(rawRefreshToken.trim().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to hash refresh token", ex);
        }
    }

    public RSAKey getPublicJwk() {
        return rsaKey.toPublicJWK();
    }
}