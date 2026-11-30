package cm.lightway.identity.credentials.application.commands;

public record AuthenticateWithEmailCommand(String email, String password) {}
