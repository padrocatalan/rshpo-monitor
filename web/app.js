/* RSHPO Monitor — app web (sense dependències). */
"use strict";

const CFG = window.RSHPO_CONFIG || {};
const LS_MINE = "rshpo.municipis";
const LS_SEEN = "rshpo.vist";
const PAGE = 30;

const TIPUS = {
  alerta: "Alerta",
  inici: "Inici de procediment",
  sorteig: "Sorteig",
  llistes: "Llistes",
  "anul·lacio": "Anul·lació / esmena",
  altres: "Altres",
};
const EVENT = {
  anunci_nou: "Nou anunci",
  procediment_nou: "Procediment obert",
  document_nou: "Nou document",
  procediment_tancat: "Procediment tancat",
  gencat_noticia: "Notícia Generalitat",
  gencat_pagina: "Pàgina actualitzada",
};
const DOCS = {
  bases: "Bases",
  llistats_provisionals_admesos: "Llistats provisionals",
  resolucio_llistats_definitius: "Resolució llistats definitius",
  llistats_definitius_admesos: "Llistats definitius",
  convocatoria_sorteig: "Convocatòria del sorteig",
  resultat_sorteig: "Resultat del sorteig",
};
const FITES = [
  ["limit_inscripcio", "Límit d'inscripció"],
  ["llistats_provisionals", "Llistes provisionals"],
  ["fi_allegacions", "Fi d'al·legacions"],
  ["llistats_definitius", "Llistes definitives"],
  ["data_sorteig", "Sorteig"],
];

const state = { anuncis: [], procs: [], events: [], gencat: {}, meta: {}, municipis: [], shown: PAGE };

// ---------------------------------------------------------------- utilitats

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
const $ = (s) => document.querySelector(s);
const norm = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const today = () => new Date().toISOString().slice(0, 10);

function fmtDate(iso) {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
  return d.toLocaleDateString("ca", { day: "numeric", month: "short", year: "numeric" });
}
function daysFrom(iso) {
  return Math.round((new Date(iso + "T12:00:00") - new Date(today() + "T12:00:00")) / 864e5);
}
function slug(s) {
  return norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function link(url, text) {
  return h("a", { href: url, target: "_blank", rel: "noopener" }, text);
}

function mine() {
  try { return JSON.parse(localStorage.getItem(LS_MINE)) || []; } catch { return []; }
}
function setMine(list) {
  localStorage.setItem(LS_MINE, JSON.stringify([...new Set(list)].sort((a, b) => a.localeCompare(b, "ca"))));
}
const isMine = (m) => !!m && mine().includes(m);

async function getJSON(name) {
  const r = await fetch(`data/${name}.json`, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return r.json();
}

// ---------------------------------------------------------------- pestanyes

function showTab(name, push = true) {
  document.querySelectorAll(".tab").forEach((s) => (s.hidden = s.id !== name));
  document.querySelectorAll(".tabs button").forEach((b) =>
    b.dataset.tab === name ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  if (push) history.replaceState(null, "", "#" + name);
}
document.querySelectorAll(".tabs button").forEach((b) =>
  b.addEventListener("click", () => { showTab(b.dataset.tab); $("#main").focus({ preventScroll: true }); }));

// ---------------------------------------------------------------- targetes

function anunciCard(a) {
  const docs = (a.documents || []).map((d, i) => link(d.url, a.documents.length > 1 ? `Document ${i + 1} (PDF)` : "Bases / document (PDF)"));
  return h("li", { class: "card" + (isMine(a.municipi) ? " mine" : "") },
    h("div", { class: "meta" },
      h("span", { class: "badge " + a.tipus }, TIPUS[a.tipus] || a.tipus),
      a.municipi && h("span", {}, a.municipi),
      a.regim && h("span", {}, "· " + a.regim),
      a.habitatges && h("span", {}, `· ${a.habitatges} habitatges`),
      h("time", { datetime: a.data }, "· " + fmtDate(a.data))),
    h("h3", {}, a.titol),
    a.cos && h("p", { class: "desc" }, a.cos),
    h("div", { class: "links" }, docs, link(a.url, "Veure a la web oficial")));
}

function eventCard(e) {
  return h("li", { class: "card" + (isMine(e.municipi) ? " mine" : "") },
    h("div", { class: "meta" },
      h("span", { class: "badge " + e.tipus }, EVENT[e.tipus] || e.tipus),
      e.municipi && h("span", {}, e.municipi),
      e.regim && h("span", {}, "· " + e.regim),
      h("time", { datetime: e.data || e.detectat }, "· " + fmtDate(e.data || e.detectat))),
    h("h3", {}, e.titol),
    e.text && e.text !== e.titol && h("p", { class: "desc" }, e.text),
    e.url && h("div", { class: "links" }, link(e.url, "Font oficial")));
}

function procCard(p) {
  const t = today();
  const next = FITES.map(([k]) => p[k]).filter((d) => d && d >= t).sort()[0];
  const fites = FITES.filter(([k]) => p[k]).map(([k, label]) => {
    const d = p[k];
    let extra = "";
    if (d === next) { const n = daysFrom(d); extra = n === 0 ? " · avui" : ` · d'aquí a ${n} dies`; }
    return h("li", { class: d < t ? "past" : d === next ? "next" : "" }, label, h("b", {}, fmtDate(d) + extra));
  });
  const docs = [];
  for (const d of p.documents || []) docs.push(link(d.url, d.nom.charAt(0) + d.nom.slice(1).toLowerCase()));
  for (const [k, items] of Object.entries(p.columnes || {})) {
    for (const it of items) docs.push(link(it.url, DOCS[k] + (it.tipus === "llistat_web" ? " (web oficial)" : " (PDF)")));
  }
  return h("li", { class: "card" + (isMine(p.municipi) ? " mine" : "") },
    h("div", { class: "meta" },
      h("span", { class: "badge " + p.estat }, p.estat === "actiu" ? "Actiu" : p.estat === "tancat" ? "Tancat" : "Retirat"),
      h("span", {}, p.municipi),
      (p.tipologia || []).length > 0 && h("span", {}, "· " + p.tipologia.join(", ").toLowerCase())),
    h("h3", {}, p.titol),
    fites.length > 0 && h("ul", { class: "timeline", "aria-label": "Calendari" }, fites),
    h("div", { class: "links" }, docs, link(p.url, "Pàgina oficial")));
}

// ---------------------------------------------------------------- vistes

function renderInici() {
  const m = state.meta;
  const ages = m.actualitzat ? Math.round((Date.now() - new Date(m.actualitzat)) / 36e5) : null;
  $("#status").replaceChildren(
    h("strong", {}, `${m.procediments_actius ?? "—"} procediments actius`),
    ` · ${state.anuncis.length} anuncis recents. Darrera comprovació: `,
    ages == null ? "—" : ages < 1 ? "fa menys d'una hora" : `fa ${ages} h`, ".");
  $("#updated").textContent = m.actualitzat ? new Date(m.actualitzat).toLocaleString("ca") : "—";

  const my = mine();
  const box = $("#mine-box");
  if (!my.length) {
    box.replaceChildren(h("div", { class: "panel" },
      h("p", {}, "Tria els municipis on buscaries habitatge i et destacarem les novetats que hi afectin."),
      h("button", { onclick: () => showTab("avisos") }, "Tria els meus municipis")));
  } else {
    const mineItems = state.anuncis.filter((a) => my.includes(a.municipi)).slice(0, 5);
    const procs = state.procs.filter((p) => p.estat === "actiu" && my.includes(p.municipi));
    box.replaceChildren(
      h("h2", {}, "Als teus municipis"),
      h("p", { class: "hint" }, my.join(" · ")),
      procs.length ? h("ol", { class: "cards" }, procs.map(procCard)) : null,
      mineItems.length ? h("ol", { class: "cards" }, mineItems.map(anunciCard))
        : h("p", { class: "empty" }, "No hi ha anuncis recents en aquests municipis."));
  }
  const evs = state.events.filter((e) => !e.inicial).slice(0, 15);
  const latest = evs.length ? evs.map(eventCard) : state.anuncis.slice(0, 15).map(anunciCard);
  $("#latest").replaceChildren(...latest);
}

function fillSelect(sel, values, labels = {}) {
  const cur = sel.value;
  sel.replaceChildren(sel.options[0], ...values.map((v) => h("option", { value: v }, labels[v] || v)));
  sel.value = cur;
}

function renderAnuncis() {
  const f = $("#f-anuncis").elements;
  const q = norm(f.q.value.trim());
  const my = mine();
  const list = state.anuncis.filter((a) =>
    (!f.mun.value || a.municipi === f.mun.value) &&
    (!f.tipus.value || a.tipus === f.tipus.value) &&
    (!f.regim.value || a.regim === f.regim.value) &&
    (!f.mine.checked || my.includes(a.municipi)) &&
    (!q || norm(a.titol + " " + (a.municipi || "")).includes(q)));
  $("#c-anuncis").textContent = `${list.length} anuncis`;
  $("#l-anuncis").replaceChildren(...list.slice(0, state.shown).map(anunciCard));
  $("#more-anuncis").hidden = list.length <= state.shown;
}

function renderProcs() {
  const f = $("#f-procs").elements;
  const list = state.procs.filter((p) =>
    (f.tancats.checked || p.estat === "actiu") && (!f.mun.value || p.municipi === f.mun.value));
  const act = list.filter((p) => p.estat === "actiu").length;
  $("#c-procs").textContent = `${act} actius${f.tancats.checked ? `, ${list.length - act} tancats` : ""}`;
  $("#l-procs").replaceChildren(...(list.length ? list.map(procCard) : [h("li", { class: "empty" }, "Cap procediment amb aquests filtres.")]));
}

function renderAvisos() {
  $("#mine-list").replaceChildren(...mine().map((m) => h("li", {}, m,
    h("button", { "aria-label": `Treu ${m}`, onclick: () => { setMine(mine().filter((x) => x !== m)); renderAll(); } }, "×"))));
  $("#tg-box").replaceChildren(CFG.telegramUrl
    ? link(CFG.telegramUrl, "Uneix-te al canal de Telegram")
    : h("span", { class: "small" }, "El canal encara no està configurat."));
  const feeds = [h("li", {}, link("feeds/tot.xml", "Tots els avisos")), h("li", {}, link("feeds/generalitat.xml", "Notícies i canvis de la Generalitat"))];
  for (const m of mine()) feeds.push(h("li", {}, link(`feeds/municipi/${slug(m)}.xml`, `Només ${m}`)));
  if (mine().length) feeds.push(h("li", { class: "small" }, "Si un municipi encara no té cap avís, el seu canal apareixerà quan n'hi hagi el primer."));
  $("#feed-list").replaceChildren(...feeds);
  const st = !("Notification" in window) ? "Aquest navegador no admet notificacions."
    : Notification.permission === "granted" ? "Notificacions activades."
    : Notification.permission === "denied" ? "Has blocat les notificacions per a aquest lloc." : "";
  $("#notif-state").textContent = st;
  $("#notif-btn").hidden = !("Notification" in window) || Notification.permission !== "default";
}

function renderGuia() {
  const pages = Object.entries(state.gencat.pagines || {});
  $("#g-pages").replaceChildren(...pages.map(([, p]) => h("li", { class: "card" },
    h("div", { class: "meta" }, p.canviat ? h("span", { class: "badge gencat_pagina" }, "Canvi detectat " + fmtDate(p.canviat))
      : h("span", {}, "Revisada " + fmtDate(p.comprovat))),
    h("h3", {}, link(p.url, p.titol)))));
  const ing = state.gencat.pagines?.["ingressos-hpo"];
  $("#g-ingressos").replaceChildren(ing ? link(ing.url, "Taules d'ingressos per accedir a un habitatge protegit") : "");
  const news = (state.gencat.actualitat || []).filter((n) => n.rellevant_hpo).slice(0, 8);
  $("#g-news").replaceChildren(...news.map((n) => h("li", { class: "card" },
    h("div", { class: "meta" }, h("time", { datetime: n.data }, fmtDate(n.data))),
    h("h3", {}, link(n.url, n.titol)), n.resum && h("p", { class: "desc" }, n.resum))));
}

function renderAll() {
  renderInici(); renderAnuncis(); renderProcs(); renderAvisos(); renderGuia();
}

// ---------------------------------------------------------------- notificacions locals

async function notifyNew() {
  const seen = localStorage.getItem(LS_SEEN);
  const newest = state.events[0]?.detectat;
  if (!newest) return;
  localStorage.setItem(LS_SEEN, newest);
  if (!seen || !("Notification" in window) || Notification.permission !== "granted") return;
  const my = mine();
  const fresh = state.events.filter((e) => e.detectat > seen && !e.inicial && (!my.length || my.includes(e.municipi)));
  if (!fresh.length) return;
  const reg = await navigator.serviceWorker?.getRegistration();
  const title = fresh.length === 1 ? fresh[0].titol : `${fresh.length} novetats d'habitatge protegit`;
  const opts = { body: fresh.slice(0, 3).map((e) => e.titol).join("\n"), icon: "icon.svg", tag: "rshpo" };
  if (reg) reg.showNotification(title, opts); else new Notification(title, opts);
}

// ---------------------------------------------------------------- inici

async function init() {
  try {
    const [anuncis, procs, events, gencat, meta, municipis] = await Promise.all(
      ["anuncis", "procediments", "esdeveniments", "generalitat", "meta", "municipis"].map(getJSON));
    Object.assign(state, { anuncis, procs, events, gencat, meta });
    state.municipis = [...new Set([...municipis.map((m) => m.nom), "Barcelona"])].sort((a, b) => a.localeCompare(b, "ca"));
  } catch (err) {
    $("#status").textContent = "No s'han pogut carregar les dades. Torna-ho a provar més tard.";
    console.error(err);
    return;
  }
  const withNews = [...new Set(state.anuncis.map((a) => a.municipi).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ca"));
  fillSelect($("#f-anuncis").elements.mun, withNews);
  fillSelect($("#f-anuncis").elements.tipus, Object.keys(TIPUS), TIPUS);
  fillSelect($("#f-anuncis").elements.regim, [...new Set(state.anuncis.map((a) => a.regim).filter(Boolean))]);
  fillSelect($("#f-procs").elements.mun, [...new Set(state.procs.map((p) => p.municipi))].sort((a, b) => a.localeCompare(b, "ca")));
  $("#mun-list").replaceChildren(...state.municipis.map((m) => h("option", { value: m })));

  $("#f-anuncis").addEventListener("input", () => { state.shown = PAGE; renderAnuncis(); });
  $("#f-procs").addEventListener("input", renderProcs);
  $("#more-anuncis").addEventListener("click", () => { state.shown += PAGE; renderAnuncis(); });
  const add = () => {
    const v = $("#mun-search").value.trim();
    const match = state.municipis.find((m) => norm(m) === norm(v));
    if (!match) { $("#mun-search").setCustomValidity("Tria un municipi de la llista"); $("#mun-search").reportValidity(); return; }
    $("#mun-search").setCustomValidity(""); $("#mun-search").value = "";
    setMine([...mine(), match]); renderAll();
  };
  $("#mun-add").addEventListener("click", add);
  $("#mun-search").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } });
  $("#mun-search").addEventListener("input", (e) => e.target.setCustomValidity(""));
  $("#notif-btn").addEventListener("click", async () => { await Notification.requestPermission(); renderAvisos(); });

  renderAll();
  notifyNew();
}

const start = location.hash.slice(1);
if (document.getElementById(start)?.classList.contains("tab")) showTab(start, false);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
init();
