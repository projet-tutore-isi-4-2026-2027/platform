package cm.lightway.auth.credentials.application.commands;

public record StartEmailRegistrationCommand(String email, String password, String locale) {}
