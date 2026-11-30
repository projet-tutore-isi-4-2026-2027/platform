package cm.lightway.identity.credentials.application.ports;

/** What we keep from a verified Google ID token. subject = the stable Google user id ("sub"). */
public record GoogleProfile(String subject, String email, boolean emailVerified) {}
