package cm.lightway.identity.sessions.application.ports;

public interface TokenSigner {
    /** Signs a JWT (RS256) and returns its compact form. */
    String sign(AccessTokenClaims claims);
}
