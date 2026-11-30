package cm.lightway.auth.credentials.application.commands;

public record VerifyPhoneCodeCommand(String phoneNumber, String code) {}
