package cm.lightway.identity.credentials.application.commands;

public record RequestPhoneCodeCommand(String phoneNumber, String locale) {}
