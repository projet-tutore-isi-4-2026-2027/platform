package cm.lightway.identity.credentials.infrastructure.security;

import cm.lightway.identity.credentials.application.VerificationSettings;
import cm.lightway.identity.credentials.application.ports.CodeGenerator;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/** LOCAL ONLY: always "123456", so the flow can be tested without the Notifications service. Codes must never be logged. */
@Component
@Profile("local")
public class FixedCodeGenerator implements CodeGenerator {

    private final int length;

    public FixedCodeGenerator(VerificationSettings settings) {
        this.length = settings.codeLength();
    }

    @Override
    public String generate() {
        return "123456789".repeat(2).substring(0, length);
    }
}
