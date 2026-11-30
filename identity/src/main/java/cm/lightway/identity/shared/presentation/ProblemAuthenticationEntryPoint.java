package cm.lightway.identity.shared.presentation;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

/** 401 in problem+json. AUTH_TOKEN_EXPIRED tells the client it should call the refresh route. */
@Component
public class ProblemAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private final ObjectMapper mapper;

    public ProblemAuthenticationEntryPoint(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException ex)
            throws IOException {
        // Nimbus reports an expired token as "Jwt expired at ...": the only way to tell it apart here.
        boolean expired = ex.getMessage() != null && ex.getMessage().toLowerCase().contains("expired");
        response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer");
        ProblemDetails.write(mapper, response, ProblemDetails.of(
                HttpStatus.UNAUTHORIZED,
                expired ? "AUTH_TOKEN_EXPIRED" : "AUTH_UNAUTHENTICATED",
                expired ? "The access token has expired." : "Authentication is required or the token is invalid.",
                request.getRequestURI(), List.of()));
    }
}
