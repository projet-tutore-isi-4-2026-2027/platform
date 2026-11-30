package cm.lightway.identity.credentials.infrastructure.security;

import cm.lightway.identity.credentials.application.ports.GoogleProfile;
import cm.lightway.identity.credentials.application.ports.GoogleTokenVerifier;
import cm.lightway.identity.credentials.domain.exceptions.InvalidGoogleToken;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;

/**
 * Verifies a Google ID token: signature (Google public keys, cached), expiry, issuer, and that the audience
 * is one of OUR OAuth client ids (otherwise a token issued to another app could be replayed here).
 * Active only when GOOGLE_CLIENT_IDS is set.
 */
@Component
@ConditionalOnExpression("!'${lightway.google.client-ids:}'.isBlank()")
public class NimbusGoogleTokenVerifier implements GoogleTokenVerifier {

    private static final String JWKS_URI = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> ISSUERS = Set.of("https://accounts.google.com", "accounts.google.com");

    private final JwtDecoder decoder;

    public NimbusGoogleTokenVerifier(@Value("${lightway.google.client-ids}") String clientIdsCsv) {
        Set<String> clientIds = Arrays.stream(clientIdsCsv.split(","))
                .map(String::trim).filter(s -> !s.isEmpty()).collect(Collectors.toSet());

        OAuth2TokenValidator<Jwt> issuerValidator = jwt -> ISSUERS.contains(jwt.getClaimAsString("iss"))
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Unexpected issuer", null));
        OAuth2TokenValidator<Jwt> audienceValidator = jwt -> jwt.getAudience() != null
                && jwt.getAudience().stream().anyMatch(clientIds::contains)
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Unexpected audience", null));

        NimbusJwtDecoder nimbus = NimbusJwtDecoder.withJwkSetUri(JWKS_URI).build();
        nimbus.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefault(), issuerValidator, audienceValidator));
        this.decoder = nimbus;
    }

    @Override
    public GoogleProfile verify(String idToken) {
        try {
            Jwt jwt = decoder.decode(idToken);
            return new GoogleProfile(
                    jwt.getSubject(), jwt.getClaimAsString("email"), Boolean.TRUE.equals(jwt.getClaimAsBoolean("email_verified")));
        } catch (JwtException | IllegalArgumentException e) {
            throw new InvalidGoogleToken();
        }
    }
}
