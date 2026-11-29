package com.tutore.identity.credentials.domain.exceptions;

import com.tutore.identity.shared.DomainException;
import org.springframework.http.HttpStatus;

public class WeakPassword extends DomainException {

    public WeakPassword(String message) {
        super("AUTH_WEAK_PASSWORD", HttpStatus.UNPROCESSABLE_ENTITY, message);
    }
}