package cm.lightway.identity.credentials.application.commands;

public record VerifyEmailCodeCommand(String email, String code) {}
