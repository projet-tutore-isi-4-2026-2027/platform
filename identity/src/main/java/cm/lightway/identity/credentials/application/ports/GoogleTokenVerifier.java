package cm.lightway.identity.credentials.application.ports;

public interface GoogleTokenVerifier {
    /** Checks signature, issuer, audience and expiry of a Google ID token. Throws InvalidGoogleToken otherwise. */
    GoogleProfile verify(String idToken);
}
