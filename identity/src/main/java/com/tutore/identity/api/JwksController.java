package com.tutore.identity.api;

import com.nimbusds.jose.jwk.JWKSet;
import com.tutore.identity.sessions.infrastructure.token.RsaJwtTokenIssuerAdapter;
import java.util.Map;
import java.util.Objects;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class JwksController {

    private final RsaJwtTokenIssuerAdapter tokenIssuerAdapter;

    public JwksController(RsaJwtTokenIssuerAdapter tokenIssuerAdapter) {
        this.tokenIssuerAdapter = Objects.requireNonNull(tokenIssuerAdapter);
    }

    @GetMapping("/.well-known/jwks.json")
    public Map<String, Object> getJwks() {
        return new JWKSet(tokenIssuerAdapter.getPublicJwk()).toJSONObject();
    }
}