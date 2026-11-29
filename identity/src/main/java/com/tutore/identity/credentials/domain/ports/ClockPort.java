package com.tutore.identity.credentials.domain.ports;

import java.time.Instant;

public interface ClockPort {

    Instant now();
}