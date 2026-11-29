package cm.lightway.identity.sessions.domain.model;

/** Who the access token is meant for (claim "aud"). */
public enum Audience {
    MOBILE("lightway-mobile"),
    ADMIN("lightway-admin");

    private final String claimValue;

    Audience(String claimValue) {
        this.claimValue = claimValue;
    }

    /** The mobile app is for drivers, the web console for administrators: never mixed (a mobile token cannot carry ADMIN). */
    public boolean isAllowedFor(String role) {
        return this == MOBILE ? "DRIVER".equals(role) : "ADMIN".equals(role);
    }

    public String claimValue() {
        return claimValue;
    }
}
