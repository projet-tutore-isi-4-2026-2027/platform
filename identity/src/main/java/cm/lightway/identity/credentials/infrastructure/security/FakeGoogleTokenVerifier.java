package cm.lightway.identity.credentials.infrastructure.security;

import cm.lightway.identity.credentials.application.ports.GoogleProfile;
import cm.lightway.identity.credentials.application.ports.GoogleTokenVerifier;
import cm.lightway.identity.credentials.domain.exceptions.InvalidGoogleToken;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * LOCAL ONLY, and only while GOOGLE_CLIENT_IDS is empty. Accepts "fake:&lt;sub&gt;:&lt;email&gt;" (or
 * "fake:&lt;sub&gt;:&lt;email&gt;:unverified") so the Google flow can be tested without a real Google token.
 * Outside the local profile there is no bean at all: the application refuses to start without GOOGLE_CLIENT_IDS.
 */
@Component
@Profile("local")
@ConditionalOnExpression("'${lightway.google.client-ids:}'.isBlank()")
public class FakeGoogleTokenVerifier implements GoogleTokenVerifier {

    @Override
    public GoogleProfile verify(String idToken) {
        String[] parts = idToken == null ? new String[0] : idToken.split(":");
        if (parts.length < 3 || !parts[0].equals("fake")) {
            throw new InvalidGoogleToken();
        }
        return new GoogleProfile(parts[1], parts[2], !(parts.length > 3 && parts[3].equals("unverified")));
    }
}
