package com.tutore.identity.shared.infrastructure;

import com.tutore.identity.credentials.domain.ports.ClockPort;
import java.time.Instant;
import org.springframework.stereotype.Component;

@Component
public class SystemClockAdapter implements ClockPort {

    @Override
    public Instant now() {
        return Instant.now();
    }
}