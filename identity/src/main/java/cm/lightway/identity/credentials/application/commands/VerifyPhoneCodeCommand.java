package cm.lightway.identity.credentials.application.commands;

public record VerifyPhoneCodeCommand(String phoneNumber, String code) {}
