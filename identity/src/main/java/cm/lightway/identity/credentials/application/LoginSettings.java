package cm.lightway.identity.credentials.application;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Brute-force protection of the password login. */
@ConfigurationProperties(prefix = "lightway.login")
public record LoginSettings(int maxPasswordFailures, Duration lockDuration) {}
