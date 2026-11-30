package cm.lightway.identity.sessions.presentation.http;

import cm.lightway.identity.sessions.application.commands.LoginWithGoogleCommand;
import cm.lightway.identity.sessions.application.commands.LoginWithGoogleHandler;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
class GoogleAuthController {

    private final LoginWithGoogleHandler loginWithGoogle;

    GoogleAuthController(LoginWithGoogleHandler loginWithGoogle) {
        this.loginWithGoogle = loginWithGoogle;
    }

    @Operation(summary = "Sign in with Google (registers, links or logs in)",
            description = "The app sends the Google ID token; the server verifies it. If the Google e-mail already "
                    + "belongs to an account here, Google is added to that account.")
    @ApiResponse(responseCode = "200", description = "Session opened (newUser=true when the account was just created)")
    @ApiResponse(responseCode = "401", description = "AUTH_INVALID_GOOGLE_TOKEN")
    @ApiResponse(responseCode = "403", description = "AUTH_ACCOUNT_SUSPENDED")
    @ApiResponse(responseCode = "422", description = "AUTH_GOOGLE_EMAIL_NOT_VERIFIED")
    @PostMapping("/google")
    AuthTokensResponse google(@Valid @RequestBody GoogleLoginRequest request) {
        return AuthTokensResponse.from(loginWithGoogle.handle(
                new LoginWithGoogleCommand(request.idToken(), request.deviceName())));
    }
}
