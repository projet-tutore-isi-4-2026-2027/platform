package cm.lightway.identity.sessions.application.commands;

import java.util.UUID;

/** userId and sessionId come from the verified access token (AuthenticatedUser), passed explicitly (19.5). */
public record LogoutCommand(UUID userId, UUID sessionId) {}
