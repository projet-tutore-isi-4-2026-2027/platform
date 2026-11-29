package cm.lightway.identity.sessions.application;

import java.util.UUID;

public record AuthTokens(String accessToken, long accessTokenExpiresInSeconds, String refreshToken,
                         long refreshTokenExpiresInSeconds, UUID userId, String role, boolean newUser) {}
