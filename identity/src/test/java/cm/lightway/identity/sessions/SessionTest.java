package cm.lightway.identity.sessions;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cm.lightway.identity.sessions.domain.exceptions.InvalidRefreshToken;
import cm.lightway.identity.sessions.domain.model.Audience;
import cm.lightway.identity.sessions.domain.model.RefreshToken;
import cm.lightway.identity.sessions.domain.model.RotationOutcome;
import cm.lightway.identity.sessions.domain.model.Session;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SessionTest {

    private static final Instant NOW = Instant.parse("2026-11-29T10:00:00Z");
    private static final Duration TTL = Duration.ofDays(60);

    private Session newSession() {
        return Session.open(UUID.randomUUID(), Audience.MOBILE, "device", "A", NOW, TTL);
    }

    @Test
    void should_rotate_refresh_token_and_slide_expiration() {
        Session session = newSession();
        Instant later = NOW.plus(Duration.ofDays(10));
        assertThat(session.rotate("A", "B", later, TTL)).isEqualTo(RotationOutcome.ROTATED);
        assertThat(session.expiresAt()).isEqualTo(later.plus(TTL));
    }

    @Test
    void should_revoke_session_when_an_already_used_token_is_replayed() {
        Session session = newSession();
        session.rotate("A", "B", NOW.plusSeconds(1), TTL);
        assertThat(session.rotate("A", "C", NOW.plusSeconds(2), TTL)).isEqualTo(RotationOutcome.REUSE_DETECTED);
        assertThat(session.revokedAt()).isNotNull();
        assertThat(session.rotate("B", "D", NOW.plusSeconds(3), TTL)).isEqualTo(RotationOutcome.REVOKED);
    }

    @Test
    void should_report_expired_after_refresh_token_lifetime() {
        assertThat(newSession().rotate("A", "B", NOW.plus(TTL), TTL)).isEqualTo(RotationOutcome.EXPIRED);
    }

    @Test
    void should_report_invalid_for_unknown_token() {
        assertThat(newSession().rotate("zzz", "B", NOW, TTL)).isEqualTo(RotationOutcome.INVALID);
    }

    @Test
    void should_reject_malformed_refresh_token() {
        assertThatThrownBy(() -> RefreshToken.parse("garbage")).isInstanceOf(InvalidRefreshToken.class);
        assertThat(RefreshToken.parse(UUID.randomUUID() + ".abc").secret()).isEqualTo("abc");
    }
}
