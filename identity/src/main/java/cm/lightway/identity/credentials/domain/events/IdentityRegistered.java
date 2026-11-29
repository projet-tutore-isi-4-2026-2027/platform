package cm.lightway.identity.credentials.domain.events;

import cm.lightway.identity.credentials.domain.model.LoginMethod;
import cm.lightway.identity.credentials.domain.model.Role;
import cm.lightway.identity.shared.domain.DomainEvent;
import java.time.Instant;
import java.util.UUID;

public record IdentityRegistered(UUID userId, Role role, LoginMethod loginMethod, Instant occurredAt) implements DomainEvent {}
