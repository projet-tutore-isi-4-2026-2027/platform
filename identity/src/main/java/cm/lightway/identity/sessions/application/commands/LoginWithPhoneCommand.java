package cm.lightway.identity.sessions.application.commands;

public record LoginWithPhoneCommand(String phoneNumber, String code, String deviceName) {}
