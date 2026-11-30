package cm.lightway.identity.credentials.infrastructure.security;

import cm.lightway.identity.credentials.application.VerificationSettings;
import cm.lightway.identity.credentials.application.ports.CodeGenerator;
import java.security.SecureRandom;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("!local")
public class SecureRandomCodeGenerator implements CodeGenerator {

    private final SecureRandom random = new SecureRandom();
    private final int length;

    public SecureRandomCodeGenerator(VerificationSettings settings) {
        this.length = settings.codeLength();
    }

    @Override
    public String generate() {
        StringBuilder code = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            code.append(random.nextInt(10));
        }
        return code.toString();
    }
}
