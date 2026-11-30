package cm.lightway.identity.sessions.infrastructure.security;

import cm.lightway.identity.sessions.application.ports.AccessTokenClaims;
import cm.lightway.identity.sessions.application.ports.PublicKeySource;
import cm.lightway.identity.sessions.application.ports.TokenSigner;
import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.KeyUse;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.util.Date;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Signs the access tokens (RS256) and publishes the matching public key (/.well-known/jwks.json). */
@Component
public class NimbusTokenSigner implements TokenSigner, PublicKeySource {

    private final RsaKeyPair keys;
    private final String issuer;
    private final RSAKey publicJwk;

    public NimbusTokenSigner(RsaKeyPair keys, @Value("${lightway.jwt.issuer}") String issuer) {
        this.keys = keys;
        this.issuer = issuer;
        try {
            String kid = new RSAKey.Builder(keys.publicKey()).build().computeThumbprint().toString();
            this.publicJwk = new RSAKey.Builder(keys.publicKey())
                    .keyUse(KeyUse.SIGNATURE).algorithm(JWSAlgorithm.RS256).keyID(kid).build();
        } catch (JOSEException e) {
            throw new IllegalStateException("Cannot compute the key id", e);
        }
    }

    @Override
    public String sign(AccessTokenClaims claims) {
        JWTClaimsSet set = new JWTClaimsSet.Builder()
                .subject(claims.userId().toString())
                .issuer(issuer)
                .audience(claims.audience().claimValue())
                .issueTime(Date.from(claims.issuedAt()))
                .expirationTime(Date.from(claims.expiresAt()))
                .jwtID(UUID.randomUUID().toString())
                .claim("role", claims.role())
                .claim("sid", claims.sessionId().toString())
                .build();
        try {
            SignedJWT jwt = new SignedJWT(
                    new JWSHeader.Builder(JWSAlgorithm.RS256).keyID(publicJwk.getKeyID()).type(JOSEObjectType.JWT).build(),
                    set);
            jwt.sign(new RSASSASigner(keys.privateKey()));
            return jwt.serialize();
        } catch (JOSEException e) {
            throw new IllegalStateException("Cannot sign the access token", e);
        }
    }

    @Override
    public Map<String, Object> jwks() {
        return new JWKSet(publicJwk).toJSONObject();
    }
}
