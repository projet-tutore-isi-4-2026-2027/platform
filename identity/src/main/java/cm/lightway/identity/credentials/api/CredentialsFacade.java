package cm.lightway.identity.credentials.api;

import java.util.Optional;
import java.util.UUID;

/**
 * Only entry point of the credentials sub-domain for the other sub-domains. Each method throws a
 * DomainException when the proof is refused; it never returns a half-valid result.
 */
public interface CredentialsFacade {

    VerifiedIdentity verifyPhoneCode(String phoneNumber, String code);

    /** Checks the e-mail confirmation code and confirms the address. */
    VerifiedIdentity verifyEmailCode(String email, String code);

    /** E-mail + password login. Refused while the address is unconfirmed. */
    VerifiedIdentity verifyEmailPassword(String email, String password);

    /** Google sign-in: logs in, links or registers. */
    VerifiedIdentity verifyGoogleToken(String idToken);

    /** Current identity of a user, or empty if it does not exist. Throws if the account is suspended. */
    Optional<VerifiedIdentity> findAuthenticableIdentity(UUID userId);
}
