package cm.lightway.identity.credentials.presentation.http;

import cm.lightway.identity.credentials.application.commands.EmailCodeResult;
import cm.lightway.identity.credentials.application.commands.ResendEmailVerificationCommand;
import cm.lightway.identity.credentials.application.commands.ResendEmailVerificationHandler;
import cm.lightway.identity.credentials.application.commands.StartEmailRegistrationCommand;
import cm.lightway.identity.credentials.application.commands.StartEmailRegistrationHandler;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth/email")
class EmailRegistrationController {

    private final StartEmailRegistrationHandler startRegistration;
    private final ResendEmailVerificationHandler resendVerification;

    EmailRegistrationController(StartEmailRegistrationHandler startRegistration,
                                ResendEmailVerificationHandler resendVerification) {
        this.startRegistration = startRegistration;
        this.resendVerification = resendVerification;
    }

    @Operation(summary = "Register with an e-mail and a password; a confirmation code is e-mailed",
            description = "The account cannot log in until the address is confirmed "
                    + "(POST /auth/email/verification). Registering again with an unconfirmed address replaces the password.")
    @ApiResponse(responseCode = "202", description = "Account created (unconfirmed); the e-mail is sent asynchronously")
    @ApiResponse(responseCode = "400", description = "VALIDATION_FAILED")
    @ApiResponse(responseCode = "409", description = "AUTH_EMAIL_ALREADY_USED: offer to log in instead")
    @ApiResponse(responseCode = "422", description = "AUTH_INVALID_EMAIL or AUTH_WEAK_PASSWORD")
    @ApiResponse(responseCode = "429", description = "AUTH_TOO_MANY_CODE_REQUESTS")
    @PostMapping("/registration")
    @ResponseStatus(HttpStatus.ACCEPTED)
    EmailCodeResponse register(@Valid @RequestBody EmailRegistrationRequest request) {
        EmailCodeResult result = startRegistration.handle(new StartEmailRegistrationCommand(
                request.email(), request.password(), request.locale() == null ? "fr" : request.locale()));
        return new EmailCodeResponse(result.expirationDelaySeconds());
    }

    @Operation(summary = "Send a new confirmation code",
            description = "Always 202 for a well-formed address: it does not reveal whether the address is registered.")
    @ApiResponse(responseCode = "202", description = "Accepted")
    @ApiResponse(responseCode = "429", description = "AUTH_TOO_MANY_CODE_REQUESTS")
    @PostMapping("/verification-code")
    @ResponseStatus(HttpStatus.ACCEPTED)
    EmailCodeResponse resend(@Valid @RequestBody EmailCodeRequest request) {
        EmailCodeResult result = resendVerification.handle(new ResendEmailVerificationCommand(
                request.email(), request.locale() == null ? "fr" : request.locale()));
        return new EmailCodeResponse(result.expirationDelaySeconds());
    }
}
