package cm.lightway.auth.credentials.application.queries;

import cm.lightway.auth.credentials.api.VerifiedIdentity;
import cm.lightway.auth.credentials.domain.repositories.IdentityRepository;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GetAuthenticableIdentityHandler {

    private final IdentityRepository identities;

    public GetAuthenticableIdentityHandler(IdentityRepository identities) {
        this.identities = identities;
    }

    @Transactional(readOnly = true)
    public Optional<VerifiedIdentity> handle(GetAuthenticableIdentityQuery query) {
        return identities.findById(query.userId()).map(identity -> {
            identity.assertCanAuthenticate();
            return new VerifiedIdentity(identity.id(), identity.role().name(), false);
        });
    }
}
