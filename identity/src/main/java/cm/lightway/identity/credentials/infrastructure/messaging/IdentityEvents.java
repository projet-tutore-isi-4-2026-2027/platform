package cm.lightway.identity.credentials.infrastructure.messaging;

public final class IdentityEvents {

    /** One topic exchange per producing service; the routing key is the eventType (21.2). */
    public static final String EXCHANGE = "identity.events";
    public static final String PRODUCER = "identity";

    private IdentityEvents() {}
}
