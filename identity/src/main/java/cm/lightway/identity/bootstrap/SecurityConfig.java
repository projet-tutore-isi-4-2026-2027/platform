package cm.lightway.identity.bootstrap;

import cm.lightway.identity.sessions.domain.model.Audience;
import cm.lightway.identity.sessions.infrastructure.security.RsaKeyPair;
import cm.lightway.identity.shared.presentation.ProblemAccessDeniedHandler;
import cm.lightway.identity.shared.presentation.ProblemAuthenticationEntryPoint;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Identity verifies its own tokens with its own public key (same rules as the gateway and the other services).
 * Method security is enabled so future admin routes can use @PreAuthorize("hasRole('ADMIN')") (19.5).
 */
@Configuration
@EnableMethodSecurity
class SecurityConfig {

    private static final String LOGOUT = "/api/v1/auth/logout";

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, JwtDecoder decoder,
                                            ProblemAuthenticationEntryPoint entryPoint,
                                            ProblemAccessDeniedHandler accessDeniedHandler,
                                            Environment environment) throws Exception {
        boolean local = environment.acceptsProfiles(Profiles.of("local"));
        BearerTokenResolver defaultResolver = new DefaultBearerTokenResolver()::resolve;
        // /auth routes are public (except logout): ignore a stale Authorization header there,
        // otherwise a client holding an expired access token could never call /auth/tokens/refresh.
        BearerTokenResolver resolver = request -> {
            String path = request.getRequestURI();
            boolean publicAuthRoute = path.startsWith("/api/v1/auth/") && !path.equals(LOGOUT);
            return publicAuthRoute ? null : defaultResolver.resolve(request);
        };

        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(
                jwt -> List.of(new SimpleGrantedAuthority("ROLE_" + jwt.getClaimAsString("role"))));

        http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(LOGOUT).authenticated()
                        .requestMatchers("/dev/**").access((authentication, context) ->
                                new AuthorizationDecision(local)) // LocalDevController exists only in the local profile
                        .requestMatchers("/api/v1/auth/**", "/.well-known/jwks.json", "/health/**",
                                "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .anyRequest().authenticated())
                .exceptionHandling(e -> e.authenticationEntryPoint(entryPoint).accessDeniedHandler(accessDeniedHandler))
                .oauth2ResourceServer(o -> o
                        .bearerTokenResolver(resolver)
                        .authenticationEntryPoint(entryPoint)
                        .accessDeniedHandler(accessDeniedHandler)
                        .jwt(j -> j.jwtAuthenticationConverter(converter)));
        return http.build();
    }

    @Bean
    JwtDecoder jwtDecoder(RsaKeyPair keys, @Value("${lightway.jwt.issuer}") String issuer) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withPublicKey(keys.publicKey()).build();
        Set<String> audiences = java.util.Arrays.stream(Audience.values())
                .map(Audience::claimValue).collect(Collectors.toSet());
        OAuth2TokenValidator<Jwt> audienceValidator = jwt -> jwt.getAudience().stream().anyMatch(audiences::contains)
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Unexpected audience", null));
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefaultWithIssuer(issuer), audienceValidator));
        return decoder;
    }
}
