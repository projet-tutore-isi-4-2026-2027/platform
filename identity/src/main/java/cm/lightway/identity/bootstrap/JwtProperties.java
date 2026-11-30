package cm.lightway.identity.bootstrap;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "lightway.jwt")
public record JwtProperties(String issuer, String privateKey, String publicKey) {}
