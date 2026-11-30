// Faux service Identité et accès, pour tester le service Comptes sans lui.
// Lance un mini serveur qui publie une clé publique et affiche des jetons de test.
import http from 'node:http';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';

const PORT = Number(process.env.FAKE_IDENTITY_PORT ?? 9081);
const KID = 'dev-key';

const { publicKey, privateKey } = await generateKeyPair('RS256');
const jwk = { ...(await exportJWK(publicKey)), kid: KID, use: 'sig', alg: 'RS256' };

function makeToken({ sub, role, aud, expiresAt = '8h' }) {
  return new SignJWT({ role, sid: crypto.randomUUID() })
    .setProtectedHeader({ alg: 'RS256', kid: KID })
    .setSubject(sub)
    .setIssuer('lightway-identity')
    .setAudience(aud)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(privateKey);
}

const DRIVER_ID = '0193a7b9-1f2e-7a4b-8c9d-0e1f2a3b4c5d';
const ADMIN_ID = '0193a7a0-1111-7a4b-8c9d-0e1f2a3b4c5d';

console.log('--- JETONS DE TEST (valables 8 h, sauf EXPIRE) ---');
console.log('\nCONDUCTEUR (DRIVER, mobile) :\n' + (await makeToken({ sub: DRIVER_ID, role: 'DRIVER', aud: 'lightway-mobile' })));
console.log('\nADMINISTRATEUR (ADMIN, plateforme web) :\n' + (await makeToken({ sub: ADMIN_ID, role: 'ADMIN', aud: 'lightway-admin' })));
console.log('\nADMINISTRATEUR SUR MOBILE (ADMIN, audience mobile) :\n' + (await makeToken({ sub: ADMIN_ID, role: 'ADMIN', aud: 'lightway-mobile' })));
console.log('\nEXPIRE (DRIVER) :\n' + (await makeToken({ sub: DRIVER_ID, role: 'DRIVER', aud: 'lightway-mobile', expiresAt: Math.floor(Date.now() / 1000) - 60 })));

http
  .createServer((req, res) => {
    if (req.url === '/.well-known/jwks.json') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=600' });
      res.end(JSON.stringify({ keys: [jwk] }));
    } else {
      res.writeHead(404).end();
    }
  })
  .listen(PORT, () => console.log(`\nFaux fournisseur prêt : http://localhost:${PORT}/.well-known/jwks.json`));