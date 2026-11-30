package com.tutore.api_gateway.security;

import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusReactiveJwtDecoder;
import org.springframework.security.oauth2.jwt.ReactiveJwtDecoder;
import org.springframework.security.oauth2.server.resource.web.server.authentication.ServerBearerTokenAuthenticationConverter;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.security.web.server.authentication.ServerAuthenticationConverter;
import reactor.core.publisher.Mono;

/**
 * The gateway validates the access token (JWT issued by the auth service) before routing.
 * Public routes: everything under /api/v1/auth/** except logout (login, registration, refresh...).
 * The Authorization header is forwarded unchanged, so services can still read the claims.
 */
@Configuration
@EnableWebFluxSecurity
class SecurityConfig {

    static final String PUBLIC_AUTH_ROUTES = "/api/v1/auth/**";
    static final String LOGOUT = "/api/v1/auth/logout";

    @Bean
    SecurityWebFilterChain securityWebFilterChain(ServerHttpSecurity http) {
        return http
                .csrf(ServerHttpSecurity.CsrfSpec::disable)
                .httpBasic(ServerHttpSecurity.HttpBasicSpec::disable)
                .formLogin(ServerHttpSecurity.FormLoginSpec::disable)
                .cors(cors -> { })   // uses spring.cloud.gateway globalcors
                .authorizeExchange(ex -> ex
                        .pathMatchers(HttpMethod.OPTIONS).permitAll()
                        .pathMatchers(LOGOUT).authenticated()
                        .pathMatchers(PUBLIC_AUTH_ROUTES, "/actuator/health/**").permitAll()
                        .anyExchange().authenticated())
                .oauth2ResourceServer(o -> o
                        .bearerTokenConverter(ignoreTokenOnPublicAuthRoutes())
                        .jwt(jwt -> { }))
                .build();
    }

    /** A stale token must not block /auth/tokens/refresh or /auth/.../login: ignore it on public auth routes. */
    private static ServerAuthenticationConverter ignoreTokenOnPublicAuthRoutes() {
        ServerBearerTokenAuthenticationConverter delegate = new ServerBearerTokenAuthenticationConverter();
        return exchange -> {
            String path = exchange.getRequest().getPath().pathWithinApplication().value();
            boolean publicAuthRoute = path.startsWith("/api/v1/auth/") && !path.equals(LOGOUT);
            return publicAuthRoute ? Mono.empty() : delegate.convert(exchange);
        };
    }

    @Bean
    ReactiveJwtDecoder jwtDecoder(@Value("${gateway.jwt.jwk-set-uri}") String jwkSetUri,
                                  @Value("${gateway.jwt.issuer}") String issuer,
                                  @Value("${gateway.jwt.audiences}") List<String> audiences) {
        NimbusReactiveJwtDecoder decoder = NimbusReactiveJwtDecoder.withJwkSetUri(jwkSetUri).build();
        OAuth2TokenValidator<Jwt> audienceValidator = jwt -> jwt.getAudience().stream().anyMatch(audiences::contains)
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Unexpected audience", null));
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefaultWithIssuer(issuer), audienceValidator));
        return decoder;
    }
}
