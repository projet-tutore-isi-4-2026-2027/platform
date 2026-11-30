package cm.lightway.auth.sessions.application.commands;

public record LoginWithPhoneCommand(String phoneNumber, String code, String deviceName) {}
