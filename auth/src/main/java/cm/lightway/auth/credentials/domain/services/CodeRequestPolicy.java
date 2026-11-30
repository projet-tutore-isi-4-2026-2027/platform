package cm.lightway.auth.credentials.domain.services;

import cm.lightway.auth.credentials.domain.exceptions.TooManyCodeRequests;

/** Domain service: limits how many codes a phone number can request in a time window. */
public final class CodeRequestPolicy {

    private CodeRequestPolicy() {}

    public static void assertAllowed(long codesIssuedInWindow, int maxRequestsPerWindow) {
        if (codesIssuedInWindow >= maxRequestsPerWindow) {
            throw new TooManyCodeRequests();
        }
    }
}
