package com.tutore.identity.credentials.infrastructure.google;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.tutore.identity.credentials.domain.exceptions.InvalidCredentials;
import com.tutore.identity.credentials.domain.model.EmailAddress;
import com.tutore.identity.credentials.domain.ports.GoogleTokenVerifier;
import java.util.Collections;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class GoogleIdTokenVerifierAdapter implements GoogleTokenVerifier {

    private final GoogleIdTokenVerifier verifier;

    public GoogleIdTokenVerifierAdapter(@Value("${app.security.google.client-id:}") String clientId) {
        this.verifier = new GoogleIdTokenVerifier.Builder(
                new NetHttpTransport(),
                GsonFactory.getDefaultInstance()
        )
                .setAudience(clientId == null || clientId.isBlank()
                        ? Collections.emptyList()
                        : Collections.singletonList(clientId.trim()))
                .build();
    }

    @Override
    public GoogleUserInfo verify(String idToken) {
        try {
            GoogleIdToken parsed = verifier.verify(idToken);
            if (parsed == null) {
                throw new InvalidCredentials("Invalid Google ID token.");
            }
            GoogleIdToken.Payload payload = parsed.getPayload();
            String email = payload.getEmail();
            boolean verified = Boolean.TRUE.equals(payload.getEmailVerified());
            String subject = payload.getSubject();

            if (email == null || email.isBlank() || subject == null || subject.isBlank()) {
                throw new InvalidCredentials("Google token payload is incomplete.");
            }

            return new GoogleUserInfo(new EmailAddress(email), subject, verified);
        } catch (InvalidCredentials ex) {
            throw ex;
        } catch (Exception ex) {
            throw new InvalidCredentials("Unable to verify Google ID token.");
        }
    }
}