// Avisos push de «Pisos de Protecció Oficial».
//
// Desa, per a cada navegador que ho demana, l'adreça de notificació i els municipis triats
// (cap dada personal: ni noms, ni correus, ni telèfons). Quan el rastrejador de GitHub troba
// novetats, crida /notify i el servei avisa només les persones a qui afecten.
//
//   GET  /vapid        clau pública per subscriure's
//   POST /subscribe    { subscription, municipis, modalitats, seguits }
//   POST /unsubscribe  { endpoint }
//   POST /notify       { events, site_url }        (Authorization: Bearer AVISOS_TOKEN)
//   GET  /stats                                    (Authorization: Bearer AVISOS_TOKEN)
import { DurableObject } from "cloudflare:workers";
import { b64u, generateVapidKeys, sendPush } from "./webpush.js";

const MAX_BODY = 16_000;
const MAX_NOTIFY_BODY = 2_000_000;
const MAX_MUNICIPIS = 60;
const MAX_SEGUITS = 100;
const BATCH = 40; // enviaments per execució (límit de subpeticions del pla gratuït)
const MODALITATS = new Set(["compra", "lloguer", "opcio_compra", "dret_superficie"]);

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function corsHeaders(env, req) {
  const allowed = String(env.ALLOWED_ORIGINS || "*").split(",").map((s) => s.trim()).filter(Boolean);
  const origin = req.headers.get("Origin") || "";
  const allow = allowed.includes("*") ? "*" : allowed.includes(origin) ? origin : allowed[0] || "";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...headers } });
}

async function readJson(req, max = MAX_BODY) {
  const text = await req.text();
  if (text.length > max) throw new HttpError(413, "massa gran");
  try { return JSON.parse(text); } catch { throw new HttpError(400, "JSON no vàlid"); }
}

function strList(v, max, maxLen) {
  if (v == null) return [];
  if (!Array.isArray(v)) throw new HttpError(400, "llista no vàlida");
  const out = [...new Set(v.filter((x) => typeof x === "string").map((x) => x.trim()).filter((x) => x && x.length <= maxLen))];
  if (out.length > max) throw new HttpError(400, "massa elements");
  return out;
}

function validSubscription(body, env) {
  const s = body?.subscription;
  const endpoint = s?.endpoint;
  let url;
  try { url = new URL(endpoint); } catch { throw new HttpError(400, "endpoint no vàlid"); }
  const httpOk = env?.DEV_ALLOW_HTTP === "1" && url.protocol === "http:"; // només per a proves locals
  if ((url.protocol !== "https:" && !httpOk) || endpoint.length > 1024) throw new HttpError(400, "endpoint no vàlid");
  const p256dh = s?.keys?.p256dh;
  const auth = s?.keys?.auth;
  try {
    if (b64u.dec(p256dh).length !== 65 || b64u.dec(auth).length !== 16) throw new Error();
  } catch { throw new HttpError(400, "claus no vàlides"); }
  return {
    endpoint, p256dh, auth,
    municipis: strList(body.municipis, MAX_MUNICIPIS, 80),
    modalitats: strList(body.modalitats, 4, 20).filter((m) => MODALITATS.has(m)),
    seguits: strList(body.seguits, MAX_SEGUITS, 64),
  };
}

function authorized(env, req) {
  const want = env.AVISOS_TOKEN ? `Bearer ${env.AVISOS_TOKEN}` : null;
  const got = req.headers.get("Authorization") || "";
  if (!want || got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return diff === 0;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const cors = corsHeaders(env, req);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const store = env.STORE.get(env.STORE.idFromName("principal"));
    try {
      if (req.method === "GET" && url.pathname === "/") return json({ ok: true, servei: "Avisos · Pisos de Protecció Oficial" }, 200, cors);
      if (req.method === "GET" && url.pathname === "/vapid") return json({ publicKey: await store.publicKey() }, 200, cors);
      if (req.method === "POST" && url.pathname === "/subscribe") return json(await store.subscribe(validSubscription(await readJson(req), env)), 200, cors);
      if (req.method === "POST" && url.pathname === "/unsubscribe") {
        const b = await readJson(req);
        return json(await store.unsubscribe(String(b?.endpoint || "")), 200, cors);
      }
      if (req.method === "POST" && url.pathname === "/notify") {
        if (!authorized(env, req)) return json({ error: "no autoritzat" }, 401);
        const b = await readJson(req, MAX_NOTIFY_BODY);
        const events = Array.isArray(b?.events) ? b.events : [];
        return json(await store.notify(events, String(b?.site_url || env.SITE_URL || "")));
      }
      if (req.method === "GET" && url.pathname === "/stats") {
        if (!authorized(env, req)) return json({ error: "no autoritzat" }, 401);
        return json(await store.stats());
      }
      return json({ error: "no trobat" }, 404, cors);
    } catch (e) {
      return json({ error: e instanceof HttpError ? e.message : "error intern" }, e instanceof HttpError ? e.status : 500, cors);
    }
  },
};

function siteLink(siteUrl, ev) {
  if (!siteUrl) return ev.url || "/";
  const base = siteUrl.endsWith("/") ? siteUrl : siteUrl + "/";
  return base + (ev.proc || String(ev.tipus || "").startsWith("procediment") || ev.tipus === "document_nou" ? "#procediments" : "#anuncis");
}

function buildPayload(evs, siteUrl) {
  if (evs.length === 1) {
    const e = evs[0];
    const lloc = e.municipi ? `${e.municipi} · ` : "";
    return { title: `${lloc}${e.etiqueta || "Novetat"}`, body: String(e.titol || "").slice(0, 180), url: siteLink(siteUrl, e), tag: String(e.id || "").slice(0, 60) };
  }
  const muns = [...new Set(evs.map((e) => e.municipi).filter(Boolean))];
  return {
    title: `${evs.length} novetats d'habitatge protegit${muns.length ? " · " + muns.slice(0, 3).join(", ") : ""}`,
    body: evs.slice(0, 3).map((e) => "• " + String(e.titol || "").slice(0, 90)).join("\n"),
    url: siteLink(siteUrl, evs[0]),
    tag: "novetats",
  };
}

export class AvisosStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.env = env;
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS subs (
        endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL,
        municipis TEXT NOT NULL, modalitats TEXT NOT NULL, seguits TEXT NOT NULL,
        creat INTEGER NOT NULL, actualitzat INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS cua (
        id INTEGER PRIMARY KEY AUTOINCREMENT, endpoint TEXT NOT NULL, payload TEXT NOT NULL,
        intents INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS config (k TEXT PRIMARY KEY, v TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS enviats (id TEXT PRIMARY KEY, quan INTEGER NOT NULL);`);
  }

  async vapidKeys() {
    const row = this.sql.exec("SELECT v FROM config WHERE k = 'vapid'").toArray()[0];
    if (row) return JSON.parse(row.v);
    // La clau privada es genera aquí i no surt mai del servei.
    const keys = await generateVapidKeys();
    this.sql.exec("INSERT OR IGNORE INTO config (k, v) VALUES ('vapid', ?)", JSON.stringify(keys));
    return JSON.parse(this.sql.exec("SELECT v FROM config WHERE k = 'vapid'").one().v);
  }

  async publicKey() {
    return (await this.vapidKeys()).publicKey;
  }

  subscribe(s) {
    const now = Date.now();
    this.sql.exec(
      `INSERT INTO subs (endpoint, p256dh, auth, municipis, modalitats, seguits, creat, actualitzat)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth,
         municipis = excluded.municipis, modalitats = excluded.modalitats, seguits = excluded.seguits,
         actualitzat = excluded.actualitzat`,
      s.endpoint, s.p256dh, s.auth, JSON.stringify(s.municipis), JSON.stringify(s.modalitats), JSON.stringify(s.seguits), now, now);
    return { ok: true, municipis: s.municipis.length, seguits: s.seguits.length };
  }

  unsubscribe(endpoint) {
    this.sql.exec("DELETE FROM subs WHERE endpoint = ?", endpoint);
    this.sql.exec("DELETE FROM cua WHERE endpoint = ?", endpoint);
    return { ok: true };
  }

  async notify(events, siteUrl) {
    // No tornem a avisar d'un esdeveniment ja enviat (per si el workflow es repeteix).
    const fresh = events.filter((e) => e && typeof e === "object" && e.id && !this.sql.exec("SELECT 1 FROM enviats WHERE id = ?", String(e.id)).toArray().length);
    const now = Date.now();
    for (const e of fresh) this.sql.exec("INSERT OR IGNORE INTO enviats (id, quan) VALUES (?, ?)", String(e.id), now);
    this.sql.exec("DELETE FROM enviats WHERE quan < ?", now - 60 * 864e5);
    let encuats = 0;
    const subs = this.sql.exec("SELECT endpoint, municipis, modalitats, seguits FROM subs").toArray();
    for (const s of subs) {
      const mun = JSON.parse(s.municipis);
      const mods = JSON.parse(s.modalitats);
      const seg = JSON.parse(s.seguits);
      const hits = fresh.filter((e) =>
        (e.municipi && mun.includes(e.municipi) && (!mods.length || !e.modalitat || mods.includes(e.modalitat))) ||
        (e.proc && seg.includes(e.proc)));
      if (!hits.length) continue;
      this.sql.exec("INSERT INTO cua (endpoint, payload) VALUES (?, ?)", s.endpoint, JSON.stringify(buildPayload(hits, siteUrl)));
      encuats++;
    }
    if (encuats) await this.ctx.storage.setAlarm(Date.now() + 100);
    return { ok: true, esdeveniments: fresh.length, subscripcions: subs.length, avisos: encuats };
  }

  async alarm() {
    const keys = await this.vapidKeys();
    const subject = this.env.VAPID_SUBJECT || "https://github.com/padrocatalan/rshpo-monitor";
    const rows = this.sql.exec("SELECT id, endpoint, payload, intents FROM cua ORDER BY id LIMIT ?", BATCH).toArray();
    for (const r of rows) {
      const sub = this.sql.exec("SELECT endpoint, p256dh, auth FROM subs WHERE endpoint = ?", r.endpoint).toArray()[0];
      if (!sub) { this.sql.exec("DELETE FROM cua WHERE id = ?", r.id); continue; }
      let status = 0;
      try { status = (await sendPush(sub, r.payload, keys, subject)).status; } catch { status = 0; }
      if (status === 404 || status === 410) {
        this.unsubscribe(sub.endpoint); // el navegador ja no vol avisos
      } else if (status >= 200 && status < 300) {
        this.sql.exec("DELETE FROM cua WHERE id = ?", r.id);
      } else if (status >= 400 && status < 500 && status !== 429) {
        this.sql.exec("DELETE FROM cua WHERE id = ?", r.id);
      } else if (r.intents >= 2) {
        this.sql.exec("DELETE FROM cua WHERE id = ?", r.id);
      } else {
        this.sql.exec("UPDATE cua SET intents = intents + 1 WHERE id = ?", r.id);
      }
    }
    const left = this.sql.exec("SELECT COUNT(*) AS n FROM cua").one().n;
    if (left) await this.ctx.storage.setAlarm(Date.now() + 2000);
  }

  stats() {
    return {
      subscripcions: this.sql.exec("SELECT COUNT(*) AS n FROM subs").one().n,
      pendents: this.sql.exec("SELECT COUNT(*) AS n FROM cua").one().n,
    };
  }
}
