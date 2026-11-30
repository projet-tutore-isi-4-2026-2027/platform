package cm.lightway.identity.sessions.application.commands;

public record LoginWithEmailPasswordCommand(String email, String password, String deviceName) {}
