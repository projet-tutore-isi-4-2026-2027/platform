package cm.lightway.auth.sessions.application.commands;

public record LoginWithEmailCodeCommand(String email, String code, String deviceName) {}
