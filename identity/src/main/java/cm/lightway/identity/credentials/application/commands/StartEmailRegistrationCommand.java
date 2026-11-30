package cm.lightway.identity.credentials.application.commands;

public record StartEmailRegistrationCommand(String email, String password, String locale) {}
