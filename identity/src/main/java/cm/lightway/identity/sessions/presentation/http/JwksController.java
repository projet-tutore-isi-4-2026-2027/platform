package cm.lightway.identity.sessions.presentation.http;

import cm.lightway.identity.sessions.application.queries.GetJwksHandler;
import io.swagger.v3.oas.annotations.Operation;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Fixed well-known path, not exposed through the gateway: read by the gateway and the other services (18.3). */
@RestController
class JwksController {

    private final GetJwksHandler getJwks;

    JwksController(GetJwksHandler getJwks) {
        this.getJwks = getJwks;
    }

    @Operation(summary = "Public key(s) to verify access tokens (JWKS)")
    @GetMapping("/.well-known/jwks.json")
    Map<String, Object> jwks() {
        return getJwks.handle();
    }
}
