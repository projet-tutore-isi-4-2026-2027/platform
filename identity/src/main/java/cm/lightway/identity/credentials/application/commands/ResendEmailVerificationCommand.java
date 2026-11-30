package cm.lightway.identity.credentials.application.commands;

public record ResendEmailVerificationCommand(String email, String locale) {}
