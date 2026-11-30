package cm.lightway.identity.sessions.application.commands;

public record LoginWithGoogleCommand(String idToken, String deviceName) {}
