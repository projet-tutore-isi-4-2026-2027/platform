package cm.lightway.auth.credentials.application.commands;

public record VerifyEmailCodeCommand(String email, String code) {}
