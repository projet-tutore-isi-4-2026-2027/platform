package cm.lightway.identity.sessions.presentation.http;

import cm.lightway.identity.sessions.application.commands.LoginWithEmailCodeCommand;
import cm.lightway.identity.sessions.application.commands.LoginWithEmailCodeHandler;
import cm.lightway.identity.sessions.application.commands.LoginWithEmailPasswordCommand;
import cm.lightway.identity.sessions.application.commands.LoginWithEmailPasswordHandler;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth/email")
class EmailAuthController {

    private final LoginWithEmailCodeHandler loginWithCode;
    private final LoginWithEmailPasswordHandler loginWithPassword;

    EmailAuthController(LoginWithEmailCodeHandler loginWithCode, LoginWithEmailPasswordHandler loginWithPassword) {
        this.loginWithCode = loginWithCode;
        this.loginWithPassword = loginWithPassword;
    }

    @Operation(summary = "Confirm the e-mail address with the code; the user is logged in at once",
            description = "newUser=true: the registration is complete (UserRegistered is published at this moment).")
    @ApiResponse(responseCode = "200", description = "Address confirmed, session opened")
    @ApiResponse(responseCode = "422", description = "AUTH_INVALID_OR_EXPIRED_CODE")
    @ApiResponse(responseCode = "429", description = "AUTH_TOO_MANY_ATTEMPTS: ask for a new code")
    @PostMapping("/verification")
    AuthTokensResponse verify(@Valid @RequestBody EmailVerificationRequest request) {
        return AuthTokensResponse.from(loginWithCode.handle(
                new LoginWithEmailCodeCommand(request.email(), request.code(), request.deviceName())));
    }

    @Operation(summary = "Log in with e-mail and password")
    @ApiResponse(responseCode = "200", description = "Session opened")
    @ApiResponse(responseCode = "401", description = "AUTH_INVALID_CREDENTIALS (unknown address and wrong password look the same)")
    @ApiResponse(responseCode = "403", description = "AUTH_EMAIL_NOT_VERIFIED (send the user to the confirmation screen) "
            + "or AUTH_ACCOUNT_SUSPENDED")
    @ApiResponse(responseCode = "429", description = "AUTH_ACCOUNT_LOCKED: too many wrong passwords, retry later")
    @PostMapping("/login")
    AuthTokensResponse login(@Valid @RequestBody EmailLoginRequest request) {
        return AuthTokensResponse.from(loginWithPassword.handle(
                new LoginWithEmailPasswordCommand(request.email(), request.password(), request.deviceName())));
    }
}
