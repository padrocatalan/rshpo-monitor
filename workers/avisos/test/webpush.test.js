import { test } from "node:test";
import assert from "node:assert/strict";
import nodeCrypto from "node:crypto";
import ece from "http_ece";
import { b64u, encrypt, generateVapidKeys, vapidAuthorization } from "../src/webpush.js";

test("el missatge xifrat es desxifra amb una implementació de referència (http_ece)", async () => {
  const receiver = nodeCrypto.createECDH("prime256v1");
  receiver.generateKeys();
  const authSecret = nodeCrypto.randomBytes(16);
  const msg = JSON.stringify({ title: "Llinars del Vallès · Procediment obert", body: "Prova amb accents: àèéíòóú ç l·l" });
  const body = await encrypt(msg, b64u.enc(receiver.getPublicKey()), b64u.enc(authSecret));
  const plain = ece.decrypt(Buffer.from(body), { version: "aes128gcm", privateKey: receiver, authSecret });
  assert.equal(plain.toString("utf8"), msg);
});

test("la capçalera VAPID porta un JWT ES256 vàlid per a l'origen del servei push", async () => {
  const keys = await generateVapidKeys();
  const h = await vapidAuthorization("https://fcm.googleapis.com/fcm/send/abc", keys, "https://example.org");
  const m = h.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/);
  assert.ok(m);
  const claims = JSON.parse(Buffer.from(b64u.dec(m[2])).toString());
  assert.equal(claims.aud, "https://fcm.googleapis.com");
  assert.ok(claims.exp > Date.now() / 1000);
  const pub = await crypto.subtle.importKey("raw", b64u.dec(m[4]), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub, b64u.dec(m[3]), new TextEncoder().encode(`${m[1]}.${m[2]}`));
  assert.ok(ok);
});

test("rebutja claus de subscripció mal formades", async () => {
  await assert.rejects(encrypt("x", b64u.enc(new Uint8Array(10)), b64u.enc(new Uint8Array(16))));
});
