package cm.lightway.identity.credentials.application;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Tunable values (open question 18.8: fixed values for now, system settings later). */
@ConfigurationProperties(prefix = "lightway.verification")
public record VerificationSettings(int codeLength, Duration ttl, int maxAttempts, int maxRequestsPerWindow,
                                   Duration requestWindow) {}
