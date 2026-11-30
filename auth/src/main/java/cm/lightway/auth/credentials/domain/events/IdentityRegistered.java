package cm.lightway.auth.credentials.domain.events;

import cm.lightway.auth.credentials.domain.model.LoginMethod;
import cm.lightway.auth.credentials.domain.model.Role;
import cm.lightway.auth.shared.domain.DomainEvent;
import java.time.Instant;
import java.util.UUID;

public record IdentityRegistered(UUID userId, Role role, LoginMethod loginMethod, Instant occurredAt) implements DomainEvent {}
