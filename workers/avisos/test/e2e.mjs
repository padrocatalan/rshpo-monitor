// Prova d'extrem a extrem: wrangler dev + un servei push simulat que desxifra els missatges.
import http from "node:http";
import nodeCrypto from "node:crypto";
import { spawn } from "node:child_process";
import ece from "http_ece";
import { b64u } from "../src/webpush.js";

const W = "http://127.0.0.1:8787";
const TOKEN = "prova-token-local-1234567890";
const received = [];
const browsers = {};
function browser(name) {
  const ecdh = nodeCrypto.createECDH("prime256v1"); ecdh.generateKeys();
  const auth = nodeCrypto.randomBytes(16);
  browsers[name] = { ecdh, auth };
  return { endpoint: `http://127.0.0.1:8799/push/${name}`, keys: { p256dh: b64u.enc(ecdh.getPublicKey()), auth: b64u.enc(auth) } };
}
const push = http.createServer((req, res) => {
  const chunks = []; req.on("data", (c) => chunks.push(c)); req.on("end", () => {
    const name = req.url.split("/").pop();
    if (name === "caducat") { res.writeHead(410); return res.end(); }
    const b = browsers[name];
    const text = ece.decrypt(Buffer.concat(chunks), { version: "aes128gcm", privateKey: b.ecdh, authSecret: b.auth }).toString();
    received.push({ name, auth: req.headers.authorization, ttl: req.headers.ttl, msg: JSON.parse(text) });
    res.writeHead(201); res.end();
  });
}).listen(8799);

const dev = spawn("npx", ["wrangler", "dev", "--port", "8787", "--ip", "127.0.0.1", "--var", "DEV_ALLOW_HTTP:1", "--var", `AVISOS_TOKEN:${TOKEN}`], { stdio: ["ignore", "pipe", "pipe"] });
let log = ""; dev.stdout.on("data", (d) => (log += d)); dev.stderr.on("data", (d) => (log += d));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 60 && !/Ready on/.test(log); i++) await sleep(500);
const call = async (path, body, auth) => {
  const r = await fetch(W + path, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", ...(auth ? { Authorization: `Bearer ${auth}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return [r.status, await r.json()];
};
const check = (cond, label) => { console.log((cond ? "OK   " : "FALLA") + " " + label); if (!cond) process.exitCode = 1; };
try {
  const [, v] = await call("/vapid");
  check(b64u.dec(v.publicKey).length === 65, "clau VAPID pública");
  check((await call("/vapid"))[1].publicKey === v.publicKey, "la clau VAPID és estable");
  check((await call("/subscribe", { subscription: browser("llinars"), municipis: ["Llinars del Vallès"], modalitats: ["lloguer"] }))[0] === 200, "subscripció Llinars (lloguer)");
  await call("/subscribe", { subscription: browser("reus"), municipis: ["Reus"] });
  await call("/subscribe", { subscription: browser("seguidor"), municipis: [], seguits: ["proc123"] });
  await call("/subscribe", { subscription: { ...browser("caducat"), endpoint: "http://127.0.0.1:8799/push/caducat" }, municipis: ["Llinars del Vallès"] });
  check((await call("/subscribe", { subscription: { endpoint: "nope", keys: {} } }))[0] === 400, "rebutja subscripcions no vàlides");
  check((await call("/notify", { events: [] }, "dolent"))[0] === 401, "/notify sense token correcte: 401");
  const events = [
    { id: "procediment_nou:a", tipus: "procediment_nou", etiqueta: "Procediment obert", titol: "Promoció de 20 habitatges de lloguer", municipi: "Llinars del Vallès", modalitat: "lloguer" },
    { id: "anunci_nou:b", tipus: "anunci_nou", etiqueta: "Nou anunci", titol: "Venda a Llinars", municipi: "Llinars del Vallès", modalitat: "compra" },
    { id: "document_nou:c", tipus: "document_nou", etiqueta: "Nou document", titol: "Llista provisional", municipi: "Girona", proc: "proc123" },
  ];
  const [, n] = await call("/notify", { events, site_url: "https://exemple.cat/" }, TOKEN);
  check(n.subscripcions === 4 && n.avisos === 3, `notify: ${JSON.stringify(n)}`);
  for (let i = 0; i < 20 && received.length < 2; i++) await sleep(500);
  await sleep(1500);
  const byName = Object.fromEntries(received.map((r) => [r.name, r]));
  check(byName.llinars?.msg.title === "Llinars del Vallès · Procediment obert", `Llinars rep només el de lloguer: ${byName.llinars?.msg.title}`);
  check(byName.llinars?.msg.url === "https://exemple.cat/#procediments", "enllaç a la pestanya de sorteigs");
  check(byName.seguidor?.msg.body === "Llista provisional", "qui segueix un procediment rep els seus documents");
  check(!byName.reus, "Reus no rep res");
  check(/^vapid t=.+, k=.+/.test(byName.llinars?.auth || ""), "capçalera VAPID present");
  const [, st] = await call("/stats", null, TOKEN);
  check(st.subscripcions === 3 && st.pendents === 0, `el navegador caducat (410) s'esborra: ${JSON.stringify(st)}`);
  const [, again] = await call("/notify", { events, site_url: "https://exemple.cat/" }, TOKEN);
  check(again.esdeveniments === 0 && again.avisos === 0, "no repeteix avisos ja enviats");
  check((await call("/unsubscribe", { endpoint: "http://127.0.0.1:8799/push/reus" }))[0] === 200, "baixa");
  check((await call("/stats", null, TOKEN))[1].subscripcions === 2, "després de la baixa en queden 2");
} catch (e) { console.log("ERROR", e); console.log(log.slice(-2000)); process.exitCode = 1; }
dev.kill("SIGINT"); push.close();
setTimeout(() => process.exit(), 1000);
