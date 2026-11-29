package com.tutore.identity.credentials.domain.exceptions;

import com.tutore.identity.shared.DomainException;
import org.springframework.http.HttpStatus;

public class AccountSuspended extends DomainException {

    public AccountSuspended(String message) {
        super("AUTH_ACCOUNT_SUSPENDED", HttpStatus.FORBIDDEN, message);
    }
}