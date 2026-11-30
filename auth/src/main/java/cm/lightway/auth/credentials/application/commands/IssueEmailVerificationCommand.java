package cm.lightway.auth.credentials.application.commands;

import java.util.UUID;

public record IssueEmailVerificationCommand(UUID identityId, String email, String locale) {}
