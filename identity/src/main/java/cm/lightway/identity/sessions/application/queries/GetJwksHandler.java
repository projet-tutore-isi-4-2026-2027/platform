package cm.lightway.identity.sessions.application.queries;

import cm.lightway.identity.sessions.application.ports.PublicKeySource;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class GetJwksHandler {

    private final PublicKeySource keys;

    public GetJwksHandler(PublicKeySource keys) {
        this.keys = keys;
    }

    public Map<String, Object> handle() {
        return keys.jwks();
    }
}
