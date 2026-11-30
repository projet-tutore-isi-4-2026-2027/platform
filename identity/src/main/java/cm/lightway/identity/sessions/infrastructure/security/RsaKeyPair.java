package cm.lightway.identity.sessions.infrastructure.security;

import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;

/** Signing keys of Identity (RS256, 19.5). */
public record RsaKeyPair(RSAPrivateKey privateKey, RSAPublicKey publicKey) {

    /** Ephemeral pair, for the local profile only: tokens stop being valid at restart. */
    public static RsaKeyPair generate() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            KeyPair pair = generator.generateKeyPair();
            return new RsaKeyPair((RSAPrivateKey) pair.getPrivate(), (RSAPublicKey) pair.getPublic());
        } catch (Exception e) {
            throw new IllegalStateException("Cannot generate RSA keys", e);
        }
    }

    /** privatePem: PKCS#8 ("BEGIN PRIVATE KEY"); publicPem: X.509 ("BEGIN PUBLIC KEY"). Literal \n are accepted (env variables). */
    public static RsaKeyPair fromPem(String privatePem, String publicPem) {
        try {
            KeyFactory factory = KeyFactory.getInstance("RSA");
            RSAPrivateKey privateKey = (RSAPrivateKey) factory.generatePrivate(new PKCS8EncodedKeySpec(decode(privatePem)));
            RSAPublicKey publicKey = (RSAPublicKey) factory.generatePublic(new X509EncodedKeySpec(decode(publicPem)));
            return new RsaKeyPair(privateKey, publicKey);
        } catch (Exception e) {
            throw new IllegalStateException("Invalid JWT_PRIVATE_KEY / JWT_PUBLIC_KEY (expected PEM, PKCS#8 and X.509)", e);
        }
    }

    private static byte[] decode(String pem) {
        String body = pem.replace("\\n", "\n")
                .replaceAll("-----BEGIN [A-Z ]+-----", "")
                .replaceAll("-----END [A-Z ]+-----", "")
                .replaceAll("\\s", "");
        return Base64.getDecoder().decode(body);
    }
}
