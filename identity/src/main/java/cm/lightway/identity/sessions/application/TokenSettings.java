package cm.lightway.identity.sessions.application;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** 19.5: access token 15 minutes, refresh token 60 days renewed at each use. */
@ConfigurationProperties(prefix = "lightway.tokens")
public record TokenSettings(Duration accessTokenTtl, Duration refreshTokenTtl) {}
