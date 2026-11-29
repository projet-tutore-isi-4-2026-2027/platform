package cm.lightway.identity.credentials.infrastructure.persistence;

import cm.lightway.identity.credentials.domain.model.LoginMethod;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface JpaIdentityRepository extends JpaRepository<IdentityEntity, UUID> {

    @EntityGraph(attributePaths = "credentials")
    Optional<IdentityEntity> findWithCredentialsById(UUID id);

    @Query("""
            select distinct i from IdentityEntity i left join fetch i.credentials
            where i.id in (select c.identity.id from CredentialEntity c
                           where c.method = :method and c.identifier = :identifier)
            """)
    Optional<IdentityEntity> findByLogin(@Param("method") LoginMethod method, @Param("identifier") String identifier);
}
