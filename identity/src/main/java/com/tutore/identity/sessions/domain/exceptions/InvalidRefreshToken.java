package com.tutore.identity.sessions.domain.exceptions;

import com.tutore.identity.shared.DomainException;
import org.springframework.http.HttpStatus;

public class InvalidRefreshToken extends DomainException {

    public InvalidRefreshToken(String message) {
        super("AUTH_INVALID_REFRESH_TOKEN", HttpStatus.UNAUTHORIZED, message);
    }
}