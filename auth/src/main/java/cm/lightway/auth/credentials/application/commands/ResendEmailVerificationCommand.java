package cm.lightway.auth.credentials.application.commands;

public record ResendEmailVerificationCommand(String email, String locale) {}
