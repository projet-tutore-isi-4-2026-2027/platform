package cm.lightway.identity.credentials.api;

import java.util.UUID;

/** What other sub-domains may know about a user. The role is "DRIVER" or "ADMIN". */
public record VerifiedIdentity(UUID userId, String role, boolean newlyRegistered) {}
