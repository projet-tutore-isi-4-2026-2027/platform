package cm.lightway.identity.sessions.application.ports;

import java.util.Map;

public interface PublicKeySource {
    /** Public JWKS document (RFC 7517) used by the gateway and the other services. */
    Map<String, Object> jwks();
}
