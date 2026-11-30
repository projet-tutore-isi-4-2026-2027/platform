package cm.lightway.identity.sessions.presentation.http;

import cm.lightway.identity.sessions.application.AuthTokens;
import java.util.UUID;

public record AuthTokensResponse(String tokenType, String accessToken, long accessTokenExpiresInSeconds,
                                 String refreshToken, long refreshTokenExpiresInSeconds, User user, boolean newUser) {

    public record User(UUID id, String role) {}

    static AuthTokensResponse from(AuthTokens t) {
        return new AuthTokensResponse("Bearer", t.accessToken(), t.accessTokenExpiresInSeconds(), t.refreshToken(),
                t.refreshTokenExpiresInSeconds(), new User(t.userId(), t.role()), t.newUser());
    }
}
