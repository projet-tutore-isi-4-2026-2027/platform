package cm.lightway.identity.sessions.application.commands;

public record LoginAdminCommand(String email, String password, String deviceName) {}
