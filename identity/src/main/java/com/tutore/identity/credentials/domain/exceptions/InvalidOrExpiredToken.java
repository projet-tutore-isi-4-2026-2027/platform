package com.tutore.identity.credentials.domain.exceptions;

import com.tutore.identity.shared.DomainException;
import org.springframework.http.HttpStatus;

public class InvalidOrExpiredToken extends DomainException {

    public InvalidOrExpiredToken(String message) {
        super("AUTH_INVALID_OR_EXPIRED_TOKEN", HttpStatus.BAD_REQUEST, message);
    }
}