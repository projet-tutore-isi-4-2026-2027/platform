package cm.lightway.auth.credentials.application.commands;

public record RequestPhoneCodeCommand(String phoneNumber, String locale) {}
