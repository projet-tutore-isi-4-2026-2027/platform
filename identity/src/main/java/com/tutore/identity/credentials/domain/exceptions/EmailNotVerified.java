package com.tutore.identity.credentials.domain.exceptions;

import com.tutore.identity.shared.DomainException;
import org.springframework.http.HttpStatus;

public class EmailNotVerified extends DomainException {

    public EmailNotVerified(String message) {
        super("AUTH_EMAIL_NOT_VERIFIED", HttpStatus.FORBIDDEN, message);
    }
}