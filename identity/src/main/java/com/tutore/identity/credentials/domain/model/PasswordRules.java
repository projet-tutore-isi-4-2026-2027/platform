package com.tutore.identity.credentials.domain.model;

import com.tutore.identity.credentials.domain.exceptions.WeakPassword;

public final class PasswordRules {

    private static final int MIN_LENGTH = 8;

    private PasswordRules() {
    }

    public static String validateRawPassword(String rawPassword) {
        if (rawPassword == null || rawPassword.isBlank()) {
            throw new WeakPassword("Password is required.");
        }
        if (rawPassword.length() < MIN_LENGTH) {
            throw new WeakPassword("Password must be at least 8 characters long.");
        }
        boolean hasUppercase = rawPassword.chars().anyMatch(Character::isUpperCase);
        boolean hasLowercase = rawPassword.chars().anyMatch(Character::isLowerCase);
        boolean hasDigit = rawPassword.chars().anyMatch(Character::isDigit);

        if (!hasUppercase || !hasLowercase || !hasDigit) {
            throw new WeakPassword(
                    "Password must contain at least one uppercase letter, one lowercase letter, and one digit."
            );
        }
        return rawPassword;
    }
}