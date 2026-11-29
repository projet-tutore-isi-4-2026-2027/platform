package com.tutore.identity.credentials.domain.ports;

import com.tutore.identity.credentials.domain.model.PasswordHash;

public interface PasswordHasher {

    PasswordHash hash(String rawPassword);

    boolean matches(String rawPassword, PasswordHash passwordHash);
}