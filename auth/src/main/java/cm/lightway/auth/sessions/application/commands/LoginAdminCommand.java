package cm.lightway.auth.sessions.application.commands;

public record LoginAdminCommand(String email, String password, String deviceName) {}
