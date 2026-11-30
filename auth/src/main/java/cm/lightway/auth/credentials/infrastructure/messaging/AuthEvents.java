package cm.lightway.auth.credentials.infrastructure.messaging;

public final class AuthEvents {

    /** One topic exchange per producing service; the routing key is the eventType (21.2). */
    public static final String EXCHANGE = "auth.events";
    public static final String PRODUCER = "auth";

    private AuthEvents() {}
}
