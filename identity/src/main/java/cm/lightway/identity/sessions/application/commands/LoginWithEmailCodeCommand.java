package cm.lightway.identity.sessions.application.commands;

public record LoginWithEmailCodeCommand(String email, String code, String deviceName) {}
