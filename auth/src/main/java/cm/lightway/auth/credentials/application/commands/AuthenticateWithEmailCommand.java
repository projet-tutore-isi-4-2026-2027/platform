package cm.lightway.auth.credentials.application.commands;

public record AuthenticateWithEmailCommand(String email, String password) {}
