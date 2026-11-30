package cm.lightway.identity.sessions.presentation.http;

import cm.lightway.identity.sessions.application.commands.LoginWithPhoneCommand;
import cm.lightway.identity.sessions.application.commands.LoginWithPhoneHandler;
import cm.lightway.identity.sessions.application.commands.LogoutCommand;
import cm.lightway.identity.sessions.application.commands.LogoutHandler;
import cm.lightway.identity.sessions.application.commands.RefreshTokensCommand;
import cm.lightway.identity.sessions.application.commands.RefreshTokensHandler;
import cm.lightway.identity.shared.presentation.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
class AuthController {

    private final LoginWithPhoneHandler loginWithPhone;
    private final RefreshTokensHandler refreshTokens;
    private final LogoutHandler logout;

    AuthController(LoginWithPhoneHandler loginWithPhone, RefreshTokensHandler refreshTokens, LogoutHandler logout) {
        this.loginWithPhone = loginWithPhone;
        this.refreshTokens = refreshTokens;
        this.logout = logout;
    }

    @Operation(summary = "Verify the SMS code: registers a new driver or logs in an existing one",
            description = "newUser=true on the first login, so the app can ask for profile information.")
    @ApiResponse(responseCode = "200", description = "Session opened")
    @ApiResponse(responseCode = "400", description = "VALIDATION_FAILED")
    @ApiResponse(responseCode = "403", description = "AUTH_ACCOUNT_SUSPENDED")
    @ApiResponse(responseCode = "422", description = "AUTH_INVALID_OR_EXPIRED_CODE")
    @ApiResponse(responseCode = "429", description = "AUTH_TOO_MANY_ATTEMPTS")
    @PostMapping("/phone/verification")
    AuthTokensResponse verifyPhone(@Valid @RequestBody PhoneVerificationRequest request) {
        return AuthTokensResponse.from(loginWithPhone.handle(
                new LoginWithPhoneCommand(request.phoneNumber(), request.code(), request.deviceName())));
    }

    @Operation(summary = "Exchange a refresh token for a new pair of tokens",
            description = "A refresh token works once. Do not send an Authorization header on this route.")
    @ApiResponse(responseCode = "200", description = "New tokens; the old refresh token is now invalid")
    @ApiResponse(responseCode = "401", description = "AUTH_INVALID_REFRESH_TOKEN, AUTH_SESSION_EXPIRED, "
            + "AUTH_SESSION_REVOKED or AUTH_REFRESH_TOKEN_REUSED: the user must log in again")
    @ApiResponse(responseCode = "409", description = "CONCURRENT_MODIFICATION: the same token was refreshed twice at once")
    @PostMapping("/tokens/refresh")
    AuthTokensResponse refresh(@Valid @RequestBody RefreshRequest request) {
        return AuthTokensResponse.from(refreshTokens.handle(new RefreshTokensCommand(request.refreshToken())));
    }

    @Operation(summary = "Close the current session (requires the access token)",
            description = "Idempotent. The session is read from the token's sid claim.")
    @ApiResponse(responseCode = "204", description = "Session closed")
    @ApiResponse(responseCode = "401", description = "AUTH_UNAUTHENTICATED or AUTH_TOKEN_EXPIRED")
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(@AuthenticationPrincipal Jwt jwt) {
        AuthenticatedUser user = AuthenticatedUser.from(jwt);
        logout.handle(new LogoutCommand(user.userId(), user.sessionId()));
    }
}
