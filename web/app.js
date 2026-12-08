/* RSHPO Monitor — app web (sense dependències). */
"use strict";
{
const CFG = window.RSHPO_CONFIG || {};
const LS_PERFIL = "rshpo.perfil";
const LS_OLD_MINE = "rshpo.municipis";
const LS_SEEN = "rshpo.vist";
const PAGE = 30;
const TABS = ["inici", "perfil", "procediments", "anuncis", "vull-un-pis", "ja-inscrit"];

const TIPUS = {
  alerta: "Alerta", inici: "Inici de procediment", sorteig: "Sorteig", llistes: "Llistes",
  "anul·lacio": "Anul·lació / esmena", altres: "Altres",
};
const MODALITATS = { compra: "Compra", lloguer: "Lloguer", opcio_compra: "Lloguer amb opció de compra", dret_superficie: "Dret de superfície" };
const EVENT = {
  anunci_nou: "Nou anunci", procediment_nou: "Procediment obert", document_nou: "Nou document",
  procediment_tancat: "Procediment tancat", gencat_noticia: "Notícia Generalitat", gencat_pagina: "Pàgina actualitzada",
};
const DOCS = {
  bases: "Bases", llistats_provisionals_admesos: "Llistats provisionals", resolucio_llistats_definitius: "Resolució llistats definitius",
  llistats_definitius_admesos: "Llistats definitius", convocatoria_sorteig: "Convocatòria del sorteig", resultat_sorteig: "Resultat del sorteig",
};
const FITES = [
  ["limit_inscripcio", "Límit d'inscripció"], ["llistats_provisionals", "Llistes provisionals"],
  ["fi_allegacions", "Fi d'al·legacions"], ["llistats_definitius", "Llistes definitives"], ["data_sorteig", "Sorteig"],
];

const state = { anuncis: [], procs: [], events: [], gencat: {}, meta: {}, municipis: [], oficines: {}, shown: PAGE };

// ------------------------------------------------------------ utilitats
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
const byCa = (a, b) => a.localeCompare(b, "ca");
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function fmtDate(iso) {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
  return d.toLocaleDateString("ca", { day: "numeric", month: "short", year: "numeric" });
}
function daysFrom(iso) {
  return Math.round((new Date(iso + "T12:00:00") - new Date(today() + "T12:00:00")) / 864e5);
}
function inDays(n) { return n === 0 ? "avui" : n === 1 ? "demà" : n > 0 ? `d'aquí a ${n} dies` : `fa ${-n} dies`; }
function slug(s) { return norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
function link(url, text) { return h("a", { href: url, target: "_blank", rel: "noopener" }, text); }

// ------------------------------------------------------------ perfil
function perfil() {
  let p = {};
  try { p = JSON.parse(localStorage.getItem(LS_PERFIL)) || {}; } catch { p = {}; }
  if (!p.municipis) {
    try { p.municipis = JSON.parse(localStorage.getItem(LS_OLD_MINE)) || []; } catch { p.municipis = []; }
  }
  return { residencia: "", inscrit: "", dataInscripcio: "", modalitats: [], seguits: [], ...p };
}
function savePerfil(patch) {
  const p = { ...perfil(), ...patch };
  p.municipis = [...new Set(p.municipis)].sort(byCa);
  try { localStorage.setItem(LS_PERFIL, JSON.stringify(p)); } catch { /* sense emmagatzematge */ }
  return p;
}
const isMine = (m) => !!m && perfil().municipis.includes(m);
function matchesPerfil(item) {
  const p = perfil();
  if (!p.municipis.length || !p.municipis.includes(item.municipi)) return false;
  return !p.modalitats.length || !item.modalitat || p.modalitats.includes(item.modalitat);
}
const isFollowed = (id) => perfil().seguits.includes(id);
function toggleFollow(id) {
  const s = perfil().seguits;
  savePerfil({ seguits: s.includes(id) ? s.filter((x) => x !== id) : [...s, id] });
  renderAll();
}
function canonicalMun(v) { return state.municipis.find((m) => norm(m) === norm(v.trim())); }

// ------------------------------------------------------------ pestanyes
function showTab(name, focus) {
  if (!TABS.includes(name)) name = "inici";
  document.querySelectorAll(".tab").forEach((s) => (s.hidden = s.id !== name));
  document.querySelectorAll(".tabs button").forEach((b) =>
    b.dataset.tab === name ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  if (location.hash.slice(1) !== name) history.replaceState(null, "", "#" + name);
  if (focus) { $("#main").focus({ preventScroll: true }); window.scrollTo(0, 0); }
}
document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab, true)));
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-go]");
  if (a) { e.preventDefault(); showTab(a.dataset.go, true); }
});
window.addEventListener("hashchange", () => {
  const id = location.hash.slice(1);
  if (TABS.includes(id)) showTab(id);
});

// ------------------------------------------------------------ fase d'un procediment
function docsOf(p) {
  const names = (p.documents || []).map((d) => norm(d.nom));
  const cols = Object.keys(p.columnes || {});
  return {
    provisional: names.some((n) => n.includes("provisional")) || cols.includes("llistats_provisionals_admesos"),
    definitiva: names.some((n) => n.includes("definitiv")) || cols.includes("llistats_definitius_admesos"),
    resultat: names.some((n) => n.includes("resultat") || n.includes("espera")) || cols.includes("resultat_sorteig"),
  };
}
function fase(p) {
  const t = today();
  const d = docsOf(p);
  if (p.estat === "tancat") return { label: "Procediment tancat", fer: "Si hi vas participar, consulta'n el resultat a la pàgina oficial o a l'àrea privada." };
  if (p.estat === "retirat") return { label: "Ja no surt a la web oficial", fer: "Comprova'n l'estat a la teva oficina d'habitatge." };
  if (d.resultat || (p.data_sorteig && p.data_sorteig <= t))
    return { label: "Sorteig fet", fer: "Comprova si surts a la llista de persones seleccionades o a la d'espera. Si et requereixen documentació, tens 10 dies hàbils per presentar-la." };
  if (d.definitiva || (p.llistats_definitius && p.llistats_definitius <= t))
    return { label: "Llista definitiva publicada", fer: p.data_sorteig ? `Sorteig previst el ${fmtDate(p.data_sorteig)}.` : "Queda pendent la data del sorteig." };
  if (p.fi_allegacions && p.fi_allegacions >= t && (d.provisional || (p.llistats_provisionals && p.llistats_provisionals <= t)))
    return { label: "Termini d'al·legacions obert", urgent: true, fer: `Comprova si surts a la llista provisional. Si no hi ets i creus que hi hauries de ser, presenta al·legacions abans del ${fmtDate(p.fi_allegacions)} (${inDays(daysFrom(p.fi_allegacions))}).` };
  if (d.provisional || (p.llistats_provisionals && p.llistats_provisionals <= t))
    return { label: "Llista provisional publicada", fer: "Comprova si hi surts." };
  if (p.limit_inscripcio && p.limit_inscripcio >= t)
    return { label: "Procediment iniciat", fer: `Hi participen les persones inscrites abans de l'inici. Data límit d'inscripció: ${fmtDate(p.limit_inscripcio)}.` };
  return { label: "En tràmit", fer: "Consulta les bases i la pàgina oficial." };
}

// ------------------------------------------------------------ targetes
function anunciCard(a) {
  const docs = (a.documents || []).map((d, i) => link(d.url, a.documents.length > 1 ? `Document ${i + 1} (PDF)` : "Bases / document (PDF)"));
  return h("li", { class: "card" + (isMine(a.municipi) ? " mine" : "") },
    h("div", { class: "meta" },
      h("span", { class: "badge " + a.tipus }, TIPUS[a.tipus] || a.tipus),
      a.municipi && h("span", {}, a.municipi),
      a.modalitat && h("span", {}, "· " + MODALITATS[a.modalitat]),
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
      e.modalitat && h("span", {}, "· " + MODALITATS[e.modalitat]),
      h("time", { datetime: e.data || e.detectat }, "· " + fmtDate(e.data || e.detectat))),
    h("h3", {}, e.titol),
    e.text && e.text !== e.titol && h("p", { class: "desc" }, e.text),
    e.url && h("div", { class: "links" }, link(e.url, "Font oficial")));
}

function procCard(p, compact) {
  const t = today();
  const next = FITES.map(([k]) => p[k]).filter((d) => d && d >= t).sort()[0];
  const fites = FITES.filter(([k]) => p[k]).map(([k, label]) => {
    const d = p[k];
    return h("li", { class: d < t ? "past" : d === next ? "next" : "" }, label,
      h("b", {}, fmtDate(d) + (d === next ? " · " + inDays(daysFrom(d)) : "")));
  });
  const docs = [];
  for (const d of p.documents || []) docs.push(link(d.url, d.nom.charAt(0) + d.nom.slice(1).toLowerCase()));
  for (const [k, items] of Object.entries(p.columnes || {}))
    for (const it of items) docs.push(link(it.url, DOCS[k] + (it.tipus === "llistat_web" ? " (web oficial)" : " (PDF)")));
  const f = fase(p);
  const followed = isFollowed(p.id);
  return h("li", { class: "card" + (isMine(p.municipi) ? " mine" : "") + (followed ? " followed" : "") },
    h("div", { class: "meta" },
      h("span", { class: "badge " + p.estat }, p.estat === "actiu" ? "Actiu" : p.estat === "tancat" ? "Tancat" : "Retirat"),
      h("span", {}, p.municipi),
      p.modalitat && h("span", {}, "· " + MODALITATS[p.modalitat]),
      p.qualificacio && h("span", {}, "· " + p.qualificacio)),
    h("h3", {}, p.titol),
    h("p", { class: "phase" + (f.urgent ? " urgent" : "") }, h("b", {}, f.label + ". "), f.fer),
    !compact && fites.length > 0 && h("ul", { class: "timeline", "aria-label": "Calendari" }, fites),
    h("div", { class: "links" },
      h("button", { class: "follow", "aria-pressed": String(followed), onclick: () => toggleFollow(p.id) }, followed ? "✓ El segueixo" : "Segueix-lo"),
      compact ? null : docs, link(p.url, "Pàgina oficial")));
}

function officeCard(o) {
  const tel = o.telefon ? h("span", {}, "Tel. ", h("a", { href: "tel:" + o.telefon.replace(/\s/g, "") }, o.telefon)) : null;
  const kind = { local: "Oficina local", comarcal: "Consell comarcal", agencia: "Agència de l'Habitatge" }[o.tipus] || "";
  return h("li", { class: "office" },
    h("div", { class: "meta" }, kind && h("span", { class: "badge" }, kind), o.confirmat === false && h("span", { class: "badge warn" }, "Pendent de confirmar")),
    h("b", {}, o.nom),
    (o.adreca || o.ciutat) && h("div", {}, [o.adreca, o.ciutat].filter(Boolean).join(", ")),
    tel, o.web && h("div", {}, link(o.web, "Web")),
    o.nota && h("p", { class: "small" }, o.nota));
}

function officeBox(mun) {
  if (!mun) return h("p", { class: "small" }, "Indica on estàs empadronat/da per veure quina oficina et correspon.");
  const info = state.oficines[mun];
  const parts = [];
  if (info?.registre_propi) {
    parts.push(h("p", { class: "callout" }, h("b", {}, `${mun} té registre propi. `), info.registre_propi.nota || ""));
  }
  if (info?.oficines?.length) {
    parts.push(h("p", { class: "small" }, `Oficines on et pots adreçar si estàs empadronat/da a ${mun}:`));
    parts.push(h("ul", { class: "offices" }, info.oficines.map(officeCard)));
    if (info.oficines.every((o) => o.tipus !== "local"))
      parts.push(h("p", { class: "small" }, "Al teu municipi no hi ha oficina local al directori oficial: et correspon el consell comarcal o directament l'Agència de l'Habitatge. Pregunta també a l'ajuntament, perquè algunes oficines donen servei als municipis veïns."));
  } else {
    parts.push(h("p", { class: "small" }, "Encara no tenim l'oficina d'aquest municipi. Consulta la ", link("https://www.registresolicitants.cat/registre/apuntate/citaprevia01.jsp", "cita prèvia del Registre"), " o pregunta a l'ajuntament."));
  }
  parts.push(h("p", { class: "src" }, "Font: cita prèvia del Registre de Sol·licitants, i correccions locals indicades."));
  return h("div", {}, parts);
}

// ------------------------------------------------------------ vistes
function renderInici() {
  const m = state.meta;
  const ages = m.actualitzat ? Math.round((Date.now() - new Date(m.actualitzat)) / 36e5) : null;
  $("#status").replaceChildren(
    h("strong", {}, `${m.procediments_actius ?? "—"} procediments actius`),
    ` · ${state.anuncis.length} anuncis recents · darrera comprovació `,
    ages == null ? "—" : ages < 1 ? "fa menys d'una hora" : `fa ${ages} h`, ".");
  $("#updated").textContent = m.actualitzat ? new Date(m.actualitzat).toLocaleString("ca") : "—";

  const p = perfil();
  const box = $("#mine-box");
  const parts = [];
  if (p.inscrit === "si" && p.dataInscripcio) {
    const c = caducitat(p.dataInscripcio);
    if (c.dies <= 90) parts.push(h("p", { class: "callout" + (c.dies < 0 ? " danger" : "") }, c.text));
  }
  const seguits = state.procs.filter((x) => p.seguits.includes(x.id));
  if (seguits.length) parts.push(h("h2", {}, "Procediments que segueixes"), h("ol", { class: "cards" }, seguits.map((x) => procCard(x, true))));
  if (!p.municipis.length) {
    parts.push(h("div", { class: "panel" },
      h("p", {}, "Desa al teu perfil els municipis on busques habitatge i què busques (compra, lloguer…), i et destacarem el que t'afecta."),
      h("button", { onclick: () => showTab("perfil", true) }, "Configura el meu perfil")));
  } else {
    const procs = state.procs.filter((x) => x.estat === "actiu" && matchesPerfil(x) && !p.seguits.includes(x.id));
    const items = state.anuncis.filter(matchesPerfil).slice(0, 5);
    const mods = p.modalitats.length ? " · " + p.modalitats.map((k) => MODALITATS[k].toLowerCase()).join(", ") : "";
    parts.push(h("h2", {}, "Al teu perfil"), h("p", { class: "hint" }, p.municipis.join(" · ") + mods));
    if (procs.length) parts.push(h("ol", { class: "cards" }, procs.map((x) => procCard(x, true))));
    parts.push(items.length ? h("ol", { class: "cards" }, items.map(anunciCard))
      : h("p", { class: "empty" }, "No hi ha anuncis recents que coincideixin amb el teu perfil."));
  }
  box.replaceChildren(...parts);
  const evs = state.events.filter((e) => !e.inicial).slice(0, 12);
  $("#latest").replaceChildren(...(evs.length ? evs.map(eventCard) : state.anuncis.slice(0, 12).map(anunciCard)));
}

function caducitat(iso) {
  const d = new Date(iso + "T12:00:00");
  d.setFullYear(d.getFullYear() + 2);
  const fi = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const dies = daysFrom(fi);
  const text = dies < 0 ? `La teva inscripció va caducar el ${fmtDate(fi)}. Renova-la o torna-t'hi a inscriure com més aviat millor.`
    : `La teva inscripció caduca el ${fmtDate(fi)} (${inDays(dies)}).${dies <= 90 ? " És hora de preparar la renovació." : ""}`;
  return { fi, dies, text };
}

function renderPerfil() {
  const p = perfil();
  const res = $("#p-residencia");
  if (document.activeElement !== res) res.value = p.residencia || "";
  $("#p-oficina").replaceChildren(officeBox(p.residencia));
  $("#p-oficina-2").replaceChildren(p.residencia ? officeBox(p.residencia) : h("p", { class: "small" }, "Indica a dalt on estàs empadronat/da i et direm on has d'anar."));
  document.querySelectorAll('input[name=inscrit]').forEach((r) => (r.checked = r.value === p.inscrit));
  $("#p-inscrit-si").hidden = p.inscrit !== "si";
  $("#p-inscrit-no").hidden = p.inscrit !== "no";
  $("#p-inscrit-nose").hidden = p.inscrit !== "nose";
  $("#p-data-inscripcio").value = p.dataInscripcio || "";
  $("#p-caducitat").textContent = p.dataInscripcio ? caducitat(p.dataInscripcio).text : "";
  $("#mine-list").replaceChildren(...p.municipis.map((m) => h("li", {}, m,
    h("button", { "aria-label": `Treu ${m}`, onclick: () => { savePerfil({ municipis: perfil().municipis.filter((x) => x !== m) }); renderAll(); } }, "×"))));
  document.querySelectorAll("#p-modalitats input").forEach((c) => (c.checked = p.modalitats.includes(c.value)));
  const seg = state.procs.filter((x) => p.seguits.includes(x.id));
  $("#p-seguits").replaceChildren(...(seg.length ? seg.map((x) => procCard(x, true)) : [h("li", { class: "empty" }, "Encara no en segueixes cap.")]));

  $("#tg-box").replaceChildren(CFG.telegramUrl ? link(CFG.telegramUrl, "Uneix-te al canal.") : h("span", { class: "small" }, "El canal encara no està configurat."));
  const feeds = [link("feeds/tot.xml", "tots els avisos")];
  for (const m of p.municipis) feeds.push(", ", link(`feeds/municipi/${slug(m)}.xml`, m));
  $("#feed-list").replaceChildren(...feeds, ".");
  const st = !("Notification" in window) ? "Aquest navegador no admet notificacions."
    : Notification.permission === "granted" ? "Notificacions activades."
    : Notification.permission === "denied" ? "Has blocat les notificacions per a aquest lloc." : "";
  $("#notif-state").textContent = st;
  $("#notif-btn").hidden = !("Notification" in window) || Notification.permission !== "default";
}

function fillSelect(sel, values, labels = {}) {
  const cur = sel.value;
  sel.replaceChildren(sel.options[0], ...values.map((v) => h("option", { value: v }, labels[v] || v)));
  sel.value = cur;
}

function renderAnuncis() {
  const f = $("#f-anuncis").elements;
  const q = norm(f.q.value.trim());
  const list = state.anuncis.filter((a) =>
    (!f.mun.value || a.municipi === f.mun.value) &&
    (!f.tipus.value || a.tipus === f.tipus.value) &&
    (!f.modalitat.value || a.modalitat === f.modalitat.value) &&
    (!f.mine.checked || matchesPerfil(a)) &&
    (!q || norm(a.titol + " " + (a.municipi || "")).includes(q)));
  $("#c-anuncis").textContent = `${list.length} anuncis`;
  $("#l-anuncis").replaceChildren(...list.slice(0, state.shown).map(anunciCard));
  $("#more-anuncis").hidden = list.length <= state.shown;
}

function renderProcs() {
  const f = $("#f-procs").elements;
  const list = state.procs.filter((p) =>
    (f.tancats.checked || p.estat === "actiu") && (!f.mun.value || p.municipi === f.mun.value) && (!f.mine.checked || isMine(p.municipi)));
  const act = list.filter((p) => p.estat === "actiu").length;
  $("#c-procs").textContent = `${act} actius${f.tancats.checked ? `, ${list.length - act} tancats` : ""}`;
  $("#l-procs").replaceChildren(...(list.length ? list.map((p) => procCard(p)) : [h("li", { class: "empty" }, "Cap procediment amb aquests filtres.")]));
}

function renderGuies() {
  const propi = Object.entries(state.oficines).filter(([m, v]) => v.registre_propi && m !== "Barcelona").map(([m]) => m).sort(byCa);
  $("#g-propi-llista").textContent = propi.length ? propi.join(", ") : "consulta la font";
  const ing = state.gencat.pagines?.["ingressos-hpo"];
  $("#g-ingressos-state").textContent = ing?.canviat ? `Darrer canvi detectat: ${fmtDate(ing.canviat)}.` : ing ? `Revisada ${fmtDate(ing.comprovat)}.` : "";

  const withProm = state.anuncis.filter((a) => a.tipus_promotor);
  if (withProm.length) {
    const n = (k) => withProm.filter((a) => a.tipus_promotor === k).length;
    const pct = (k) => Math.round((100 * n(k)) / withProm.length);
    const row = (k, label) => h("div", { class: "bar" }, h("span", {}, label), h("i", { style: `--w:${pct(k)}%` }), h("b", {}, `${n(k)} (${pct(k)}%)`));
    $("#g-qui-dades").replaceChildren(h("div", { class: "panel" },
      h("p", { class: "small" }, `Dels ${withProm.length} anuncis recents que indiquen el promotor al títol:`),
      row("privat", "Empreses privades"), row("public", "Promotors públics"), row("social", "Fundacions i cooperatives"),
      h("p", { class: "small" }, "Classificació aproximada feta a partir del nom del promotor.")));
  }

  const p = perfil();
  $("#ji-caducitat").replaceChildren(p.dataInscripcio ? h("span", {}, " → ", caducitat(p.dataInscripcio).text)
    : h("span", {}, " → ", h("a", { href: "#perfil", "data-go": "perfil" }, "Desa la data d'inscripció al perfil"), " i et direm quan caduca."));
  const of = state.oficines[p.residencia]?.oficines?.[0];
  $("#ji-oficina").replaceChildren(of ? h("span", {}, " → La teva: ", h("b", {}, of.nom), of.telefon ? ` (tel. ${of.telefon})` : "", ". ", h("a", { href: "#perfil", "data-go": "perfil" }, "Totes les opcions"))
    : h("span", {}, " → ", h("a", { href: "#perfil", "data-go": "perfil" }, "Indica on estàs empadronat/da"), " i et direm on has d'anar."));

  const pages = Object.entries(state.gencat.pagines || {});
  $("#g-pages").replaceChildren(...pages.map(([, pg]) => h("li", { class: "card" },
    h("div", { class: "meta" }, pg.canviat ? h("span", { class: "badge gencat_pagina" }, "Canvi detectat " + fmtDate(pg.canviat)) : h("span", {}, "Revisada " + fmtDate(pg.comprovat))),
    h("h3", {}, link(pg.url, pg.titol)))));
  const news = (state.gencat.actualitat || []).filter((n) => n.rellevant_hpo).slice(0, 6);
  $("#g-news").replaceChildren(...news.map((n) => h("li", { class: "card" },
    h("div", { class: "meta" }, h("time", { datetime: n.data }, fmtDate(n.data))),
    h("h3", {}, link(n.url, n.titol)), n.resum && h("p", { class: "desc" }, n.resum))));
}

function renderAll() { renderInici(); renderPerfil(); renderAnuncis(); renderProcs(); renderGuies(); }

// ------------------------------------------------------------ notificacions locals
async function notifyNew() {
  const seen = localStorage.getItem(LS_SEEN);
  const newest = state.events[0]?.detectat;
  if (!newest) return;
  try { localStorage.setItem(LS_SEEN, newest); } catch { /* res */ }
  if (!seen || !("Notification" in window) || Notification.permission !== "granted") return;
  const p = perfil();
  const fresh = state.events.filter((e) => e.detectat > seen && !e.inicial && (matchesPerfil(e) || p.seguits.includes(e.proc)));
  if (!fresh.length) return;
  const reg = await navigator.serviceWorker?.getRegistration();
  const title = fresh.length === 1 ? fresh[0].titol : `${fresh.length} novetats d'habitatge protegit per a tu`;
  const opts = { body: fresh.slice(0, 3).map((e) => e.titol).join("\n"), icon: "icon.svg", tag: "rshpo" };
  if (reg) reg.showNotification(title, opts); else new Notification(title, opts);
}

// ------------------------------------------------------------ inici
async function getJSON(name, fallback) {
  try {
    const r = await fetch(`data/${name}.json`, { cache: "no-cache" });
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return await r.json();
  } catch (err) {
    if (fallback !== undefined) return fallback;
    throw err;
  }
}

async function init() {
  try {
    const [anuncis, procs, events, gencat, meta, municipis, oficines] = await Promise.all([
      getJSON("anuncis"), getJSON("procediments"), getJSON("esdeveniments"), getJSON("generalitat", {}),
      getJSON("meta", {}), getJSON("municipis"), getJSON("oficines", {})]);
    Object.assign(state, { anuncis, procs, events, gencat, meta, oficines });
    state.municipis = [...new Set([...municipis.map((m) => m.nom), ...Object.keys(oficines), "Barcelona"])].sort(byCa);
  } catch (err) {
    $("#status").textContent = "No s'han pogut carregar les dades. Torna-ho a provar més tard.";
    console.error(err);
    return;
  }
  const withNews = [...new Set(state.anuncis.map((a) => a.municipi).filter(Boolean))].sort(byCa);
  fillSelect($("#f-anuncis").elements.mun, withNews);
  fillSelect($("#f-anuncis").elements.tipus, Object.keys(TIPUS), TIPUS);
  fillSelect($("#f-anuncis").elements.modalitat, Object.keys(MODALITATS), MODALITATS);
  fillSelect($("#f-procs").elements.mun, [...new Set(state.procs.map((p) => p.municipi))].sort(byCa));
  $("#mun-list").replaceChildren(...state.municipis.map((m) => h("option", { value: m })));

  $("#f-anuncis").addEventListener("input", () => { state.shown = PAGE; renderAnuncis(); });
  $("#f-procs").addEventListener("input", renderProcs);
  $("#more-anuncis").addEventListener("click", () => { state.shown += PAGE; renderAnuncis(); });

  const res = $("#p-residencia");
  res.addEventListener("change", () => {
    const m = canonicalMun(res.value);
    res.setCustomValidity(m || !res.value ? "" : "Tria un municipi de la llista");
    res.reportValidity();
    if (m || !res.value) { savePerfil({ residencia: m || "" }); renderAll(); }
  });
  document.querySelectorAll("input[name=inscrit]").forEach((r) => r.addEventListener("change", () => { savePerfil({ inscrit: r.value }); renderAll(); }));
  $("#p-data-inscripcio").addEventListener("change", (e) => { savePerfil({ dataInscripcio: e.target.value }); renderAll(); });
  document.querySelectorAll("#p-modalitats input").forEach((c) => c.addEventListener("change", () => {
    savePerfil({ modalitats: [...document.querySelectorAll("#p-modalitats input:checked")].map((x) => x.value) }); renderAll();
  }));
  const add = () => {
    const inp = $("#mun-search");
    const m = canonicalMun(inp.value);
    if (!m) { inp.setCustomValidity("Tria un municipi de la llista"); inp.reportValidity(); return; }
    inp.setCustomValidity(""); inp.value = "";
    savePerfil({ municipis: [...perfil().municipis, m] }); renderAll();
  };
  $("#mun-add").addEventListener("click", add);
  $("#mun-search").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } });
  $("#mun-search").addEventListener("input", (e) => e.target.setCustomValidity(""));
  $("#notif-btn").addEventListener("click", async () => { try { await Notification.requestPermission(); } catch { /* res */ } renderPerfil(); });

  renderAll();
  notifyNew();
}

showTab(location.hash.slice(1) || "inici");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
init();
}
