package cm.lightway.auth.sessions.application.commands;

public record LoginWithGoogleCommand(String idToken, String deviceName) {}
