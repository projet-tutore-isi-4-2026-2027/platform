package com.tutore.identity.credentials.domain.exceptions;

import com.tutore.identity.shared.DomainException;
import org.springframework.http.HttpStatus;

public class InvalidCredentials extends DomainException {

    public InvalidCredentials(String message) {
        super("AUTH_INVALID_CREDENTIALS", HttpStatus.UNAUTHORIZED, message);
    }
}