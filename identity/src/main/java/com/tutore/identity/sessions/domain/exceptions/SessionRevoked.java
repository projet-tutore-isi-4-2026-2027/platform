package com.tutore.identity.sessions.domain.exceptions;

import com.tutore.identity.shared.DomainException;
import org.springframework.http.HttpStatus;

public class SessionRevoked extends DomainException {

    public SessionRevoked(String message) {
        super("AUTH_SESSION_REVOKED", HttpStatus.UNAUTHORIZED, message);
    }
}