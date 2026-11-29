package com.tutore.identity.credentials.domain.exceptions;

import com.tutore.identity.shared.DomainException;
import org.springframework.http.HttpStatus;

public class InvalidEmailAddress extends DomainException {

    public InvalidEmailAddress(String message) {
        super("AUTH_INVALID_EMAIL", HttpStatus.BAD_REQUEST, message);
    }
}