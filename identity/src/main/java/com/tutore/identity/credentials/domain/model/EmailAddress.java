package com.tutore.identity.credentials.domain.model;

import com.tutore.identity.credentials.domain.exceptions.InvalidEmailAddress;
import java.util.Locale;
import java.util.regex.Pattern;

public record EmailAddress(String value) {

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    public EmailAddress {
        if (value == null || value.isBlank()) {
            throw new InvalidEmailAddress("Email address is required.");
        }
        String normalized = value.trim().toLowerCase(Locale.ROOT);
        if (!EMAIL_PATTERN.matcher(normalized).matches()) {
            throw new InvalidEmailAddress("Email address format is invalid.");
        }
        value = normalized;
    }
}