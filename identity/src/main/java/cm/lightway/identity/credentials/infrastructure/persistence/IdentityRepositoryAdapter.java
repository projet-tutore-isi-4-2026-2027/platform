package cm.lightway.identity.credentials.infrastructure.persistence;

import cm.lightway.identity.credentials.domain.model.Identity;
import cm.lightway.identity.credentials.domain.model.LoginMethod;
import cm.lightway.identity.credentials.domain.repositories.IdentityRepository;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class IdentityRepositoryAdapter implements IdentityRepository {

    private final JpaIdentityRepository jpa;

    IdentityRepositoryAdapter(JpaIdentityRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public Optional<Identity> findByLogin(LoginMethod method, String identifier) {
        return jpa.findByLogin(method, identifier).map(IdentityMapper::toDomain);
    }

    @Override
    public Optional<Identity> findById(UUID id) {
        return jpa.findWithCredentialsById(id).map(IdentityMapper::toDomain);
    }

    @Override
    public Identity save(Identity identity) {
        return IdentityMapper.toDomain(jpa.save(IdentityMapper.toEntity(identity)));
    }
}
