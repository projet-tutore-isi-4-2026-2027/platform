package cm.lightway.identity.sessions.presentation.http;

import cm.lightway.identity.sessions.application.commands.LoginAdminCommand;
import cm.lightway.identity.sessions.application.commands.LoginAdminHandler;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth/admin")
class AdminAuthController {

    private final LoginAdminHandler loginAdmin;

    AdminAuthController(LoginAdminHandler loginAdmin) {
        this.loginAdmin = loginAdmin;
    }

    @Operation(summary = "Administrator login (web console)",
            description = "Accounts are created by the create-admin command, never through the API. "
                    + "The access token has aud = lightway-admin and role = ADMIN.")
    @ApiResponse(responseCode = "200", description = "Session opened")
    @ApiResponse(responseCode = "401", description = "AUTH_INVALID_CREDENTIALS")
    @ApiResponse(responseCode = "403", description = "AUTH_CLIENT_NOT_ALLOWED (the account is not an administrator)")
    @ApiResponse(responseCode = "429", description = "AUTH_ACCOUNT_LOCKED")
    @PostMapping("/login")
    AuthTokensResponse login(@Valid @RequestBody AdminLoginRequest request) {
        return AuthTokensResponse.from(loginAdmin.handle(
                new LoginAdminCommand(request.email(), request.password(), request.deviceName())));
    }
}
