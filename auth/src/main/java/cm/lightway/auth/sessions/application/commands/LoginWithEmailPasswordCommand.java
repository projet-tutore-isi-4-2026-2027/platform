package cm.lightway.auth.sessions.application.commands;

public record LoginWithEmailPasswordCommand(String email, String password, String deviceName) {}
