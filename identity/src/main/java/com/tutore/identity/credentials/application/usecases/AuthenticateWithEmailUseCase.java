package com.tutore.identity.credentials.application.usecases;

import com.tutore.identity.credentials.domain.exceptions.EmailNotVerified;
import com.tutore.identity.credentials.domain.exceptions.InvalidCredentials;
import com.tutore.identity.credentials.domain.model.Credential;
import com.tutore.identity.credentials.domain.model.CredentialType;
import com.tutore.identity.credentials.domain.model.EmailAddress;
import com.tutore.identity.credentials.domain.model.Identity;
import com.tutore.identity.credentials.domain.ports.IdentityRepository;
import com.tutore.identity.credentials.domain.ports.PasswordHasher;
import java.util.Objects;

public class AuthenticateWithEmailUseCase {

    private final IdentityRepository identityRepository;
    private final PasswordHasher passwordHasher;
    private final boolean requireVerifiedEmail;

    public AuthenticateWithEmailUseCase(
            IdentityRepository identityRepository,
            PasswordHasher passwordHasher,
            boolean requireVerifiedEmail
    ) {
        this.identityRepository = Objects.requireNonNull(identityRepository);
        this.passwordHasher = Objects.requireNonNull(passwordHasher);
        this.requireVerifiedEmail = requireVerifiedEmail;
    }

    public Identity execute(String rawEmail, String rawPassword) {
        EmailAddress email = new EmailAddress(rawEmail);
        if (rawPassword == null || rawPassword.isBlank()) {
            throw new InvalidCredentials("Invalid email or password.");
        }

        Identity identity = identityRepository.findByEmail(email)
                .orElseThrow(() -> new InvalidCredentials("Invalid email or password."));

        identity.ensureActive();

        Credential emailCredential = identity.findCredential(CredentialType.EMAIL)
                .orElseThrow(() -> new InvalidCredentials("Invalid email or password."));

        if (emailCredential.getPasswordHash() == null
                || !passwordHasher.matches(rawPassword, emailCredential.getPasswordHash())) {
            throw new InvalidCredentials("Invalid email or password.");
        }

        if (requireVerifiedEmail && !emailCredential.isEmailVerified()) {
            throw new EmailNotVerified("Email address must be verified before signing in.");
        }

        return identity;
    }
}