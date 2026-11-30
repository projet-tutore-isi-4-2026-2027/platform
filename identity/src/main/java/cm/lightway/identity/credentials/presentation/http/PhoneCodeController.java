package cm.lightway.identity.credentials.presentation.http;

import cm.lightway.identity.credentials.application.commands.RequestPhoneCodeCommand;
import cm.lightway.identity.credentials.application.commands.RequestPhoneCodeHandler;
import cm.lightway.identity.credentials.application.commands.RequestPhoneCodeResult;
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
@RequestMapping("/api/v1/auth/phone")
class PhoneCodeController {

    private final RequestPhoneCodeHandler requestPhoneCode;

    PhoneCodeController(RequestPhoneCodeHandler requestPhoneCode) {
        this.requestPhoneCode = requestPhoneCode;
    }

    @Operation(summary = "Request an SMS verification code (registration and login)",
            description = "Always answers 202 for a well-formed number, whether or not it is already registered.")
    @ApiResponse(responseCode = "202", description = "Code issued; the SMS is sent asynchronously")
    @ApiResponse(responseCode = "400", description = "VALIDATION_FAILED")
    @ApiResponse(responseCode = "429", description = "AUTH_TOO_MANY_CODE_REQUESTS")
    @PostMapping("/code")
    @ResponseStatus(HttpStatus.ACCEPTED)
    PhoneCodeResponse requestCode(@Valid @RequestBody PhoneCodeRequest request) {
        RequestPhoneCodeResult result = requestPhoneCode.handle(new RequestPhoneCodeCommand(
                request.phoneNumber(), request.locale() == null ? "fr" : request.locale()));
        return new PhoneCodeResponse(result.expirationDelaySeconds());
    }
}
