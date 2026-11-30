package cm.lightway.identity.bootstrap;

import cm.lightway.identity.sessions.infrastructure.security.RsaKeyPair;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;

@Configuration
class JwtKeysConfig {

    private static final Logger log = LoggerFactory.getLogger(JwtKeysConfig.class);

    @Bean
    RsaKeyPair rsaKeyPair(JwtProperties properties, Environment environment) {
        boolean configured = properties.privateKey() != null && !properties.privateKey().isBlank()
                && properties.publicKey() != null && !properties.publicKey().isBlank();
        if (configured) {
            return RsaKeyPair.fromPem(properties.privateKey(), properties.publicKey());
        }
        if (environment.acceptsProfiles(Profiles.of("local"))) {
            log.warn("JWT_PRIVATE_KEY / JWT_PUBLIC_KEY not set: generated an EPHEMERAL key pair (local profile only)");
            return RsaKeyPair.generate();
        }
        throw new IllegalStateException("JWT_PRIVATE_KEY and JWT_PUBLIC_KEY are required outside the local profile");
    }
}
