package cm.lightway.identity.credentials.application.ports;

public interface CodeHasher {
    /** The hash is bound to the phone number so a code cannot be replayed for another number. */
    String hash(String phoneNumber, String code);
}
