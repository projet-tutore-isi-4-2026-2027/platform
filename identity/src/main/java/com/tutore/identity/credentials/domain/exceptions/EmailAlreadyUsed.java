package com.tutore.identity.credentials.domain.exceptions;

import com.tutore.identity.shared.DomainException;
import org.springframework.http.HttpStatus;

public class EmailAlreadyUsed extends DomainException {

    public EmailAlreadyUsed(String message) {
        super("AUTH_EMAIL_ALREADY_USED", HttpStatus.CONFLICT, message);
    }
}