package com.tutore.identity.credentials.domain.ports;

import com.tutore.identity.credentials.domain.model.EmailAddress;

public interface GoogleTokenVerifier {

    record GoogleUserInfo(EmailAddress email, String subject, boolean emailVerified) {
    }

    GoogleUserInfo verify(String idToken);
}