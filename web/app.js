/* Pisos de Protecció Oficial — app web (sense dependències). */
"use strict";
{
const CFG = window.RSHPO_CONFIG || {};
const LS_PERFIL = "rshpo.perfil";
const LS_OLD_MINE = "rshpo.municipis";
const LS_SEEN = "rshpo.vist";
const LS_APTE = "rshpo.apte";
const PAGE = 30;
// Data de la darrera revisió humana dels textos de les guies. Actualitza-la quan es revisin.
const GUIA_REVISADA = "2026-12-08";
const HORES_AVIS = 12;   // dades sense actualitzar: avís
const HORES_GREU = 48;   // dades sense actualitzar: avís greu
const MESOS_REVISIO = 6; // guies sense revisar: avís
// Pàgines oficials de les quals depèn cada pestanya.
const FONTS_DE = {
  apte: ["ingressos-hpo", "zones-hpo", "registre-requisits"],
  "vull-un-pis": ["hpo", "faqs-acces", "ingressos-hpo", "preus-maxims", "registre-que-es", "registre-requisits", "registre-adjudicacio", "registre-formalitzacio", "registre-normativa"],
  "ja-inscrit": ["faqs-tramits", "registre-que-es", "registre-adjudicacio", "registre-reclamacions"],
};
const TABS = ["inici", "apte", "perfil", "procediments", "anuncis", "vull-un-pis", "ja-inscrit", "installa"];

const TIPUS = {
  alerta: "Alerta", inici: "Inici de procediment", sorteig: "Sorteig", llistes: "Llistes",
  "anul·lacio": "Anul·lació / esmena", altres: "Altres",
};
const MODALITATS = { compra: "Compra", lloguer: "Lloguer", opcio_compra: "Lloguer amb opció de compra", dret_superficie: "Dret de superfície" };
const EVENT = {
  anunci_nou: "Nou anunci", procediment_nou: "Procediment obert", document_nou: "Nou document",
  procediment_tancat: "Procediment tancat", gencat_noticia: "Notícia Generalitat", gencat_pagina: "Pàgina actualitzada",
};
const TIPUS_IC = { alerta: "bell", inici: "home", sorteig: "dice", llistes: "list", "anul·lacio": "alert", altres: "info" };
const EVENT_IC = {
  anunci_nou: "list", procediment_nou: "home", document_nou: "file", procediment_tancat: "check",
  gencat_noticia: "info", gencat_pagina: "refresh",
};
const DOCS = {
  bases: "Bases", llistats_provisionals_admesos: "Llistats provisionals", resolucio_llistats_definitius: "Resolució llistats definitius",
  llistats_definitius_admesos: "Llistats definitius", convocatoria_sorteig: "Convocatòria del sorteig", resultat_sorteig: "Resultat del sorteig",
};
const FITES = [
  ["limit_inscripcio", "Límit d'inscripció"], ["llistats_provisionals", "Llistes provisionals"],
  ["fi_allegacions", "Fi d'al·legacions"], ["llistats_definitius", "Llistes definitives"], ["data_sorteig", "Sorteig"],
];

const state = { anuncis: [], procs: [], events: [], gencat: {}, meta: {}, municipis: [], oficines: {}, ingressos: null, shown: PAGE };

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
const SVG = "http://www.w3.org/2000/svg";
function icon(name, cls = "ic") {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", cls);
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(SVG, "use");
  use.setAttribute("href", "#i-" + name);
  svg.append(use);
  return svg;
}
const eur = (n) => n.toLocaleString("ca", { maximumFractionDigits: 0 }) + " €";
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
  schedulePushSync();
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
  const hash = name === "inici" ? "" : "#" + name;
  if (location.hash !== hash) history.replaceState(null, "", location.pathname + location.search + hash);
  if (focus) { $("#main").focus({ preventScroll: true }); window.scrollTo(0, 0); }
  if (typeof renderAvisosWeb === "function" && state.meta.actualitzat !== undefined) renderAvisosWeb();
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
      h("span", { class: "badge " + a.tipus }, icon(TIPUS_IC[a.tipus] || "info"), TIPUS[a.tipus] || a.tipus),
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
      h("span", { class: "badge " + e.tipus }, icon(EVENT_IC[e.tipus] || "info"), EVENT[e.tipus] || e.tipus),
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
    h("p", { class: "phase" + (f.urgent ? " urgent" : "") }, icon(f.urgent ? "alert" : "info"), h("span", {}, h("b", {}, f.label + ". "), f.fer)),
    !compact && fites.length > 0 && h("ul", { class: "timeline", "aria-label": "Calendari" }, fites),
    h("div", { class: "links" },
      h("button", { class: "follow", "aria-pressed": String(followed), onclick: () => toggleFollow(p.id) }, icon(followed ? "check" : "bell"), followed ? "El segueixo" : "Segueix-lo"),
      compact ? null : docs, link(p.url, "Pàgina oficial")));
}

function officeCard(o) {
  const tel = o.telefon ? h("div", { class: "row" }, icon("phone"), h("a", { href: "tel:" + o.telefon.replace(/\s/g, "") }, o.telefon)) : null;
  const kind = { local: "Oficina local", comarcal: "Consell comarcal", agencia: "Agència de l'Habitatge" }[o.tipus] || "";
  return h("li", { class: "office" },
    h("div", { class: "meta" }, kind && h("span", { class: "badge" }, kind), o.confirmat === false && h("span", { class: "badge warn" }, "Pendent de confirmar")),
    h("b", {}, o.nom),
    (o.adreca || o.ciutat) && h("div", { class: "row" }, icon("pin"), [o.adreca, o.ciutat].filter(Boolean).join(", ")),
    tel, o.web && h("div", { class: "row" }, icon("external"), link(o.web, "Web")),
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
    const teLocal = info.oficines.some((o) => o.tipus === "local");
    parts.push(h("p", { class: "small" }, teLocal
      ? `Si estàs empadronat/da a ${mun}, la teva oficina és la local. L'Agència de l'Habitatge t'informa per telèfon.`
      : `On has d'anar si estàs empadronat/da a ${mun}:`));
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
  $("#status").replaceChildren(icon("refresh"), h("span", {},
    h("strong", {}, `${m.procediments_actius ?? "—"} procediments actius`),
    ` · ${state.anuncis.length} anuncis recents · darrera comprovació `,
    ages == null ? "—" : ages < 1 ? "fa menys d'una hora" : `fa ${ages} h`, "."));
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
  renderPushState();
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

// ------------------------------------------------------------ puc optar-hi?
const PTSH = {
  "ADFA 1": "àrea de demanda forta i acreditada", "ADFA 2": "àrea de demanda forta i acreditada",
  Preferent: "àrea preferent", "No preferent": "àrea no preferent", Rural: "àrea rural",
};
const DOC_EXTRA = {
  norenda: [
    ["aeat", "Certificat de l'Agència Tributària que diu que no vas presentar la declaració de la renda."],
    ["responsable", "Declaració responsable i justificants dels ingressos i retencions (nòmines, certificat de la pensió o de l'atur…)."],
  ],
  separat: [["conveni", "Conveni regulador i sentència de separació o divorci."]],
  llei24: [["llei24", h("span", {}, "Document per a persones afectades per la Llei 24/2015. ",
    link("https://www.registresolicitants.cat/files/Comunicacio%20RSHPO.pdf", "Descarrega'l (PDF)"))]],
};
function apteState() {
  try { return { req: [], docs: [], cas: [], ...JSON.parse(localStorage.getItem(LS_APTE)) }; } catch { return { req: [], docs: [], cas: [] }; }
}
function saveApte(patch) {
  try { localStorage.setItem(LS_APTE, JSON.stringify({ ...apteState(), ...patch })); } catch { /* res */ }
}
function zonaDe(mun) {
  const d = state.ingressos?.municipis || {};
  return mun ? d[mun] || d[Object.keys(d).find((k) => norm(k) === norm(mun))] : null;
}
function limit(bloc, membres, zona) {
  const vals = bloc.files[zona ? "Zona " + zona : "Totes"];
  if (!vals) return null;
  return vals[Math.min(membres, vals.length) - 1];
}
function calcul() {
  const f = $("#calc").elements;
  const membres = Number(f.membres.value || 0);
  const ing = f.ingressos.value === "" ? null : Number(f.ingressos.value);
  const mun = canonicalMun(f.municipi.value || "");
  return { membres, ing, mun, z: zonaDe(mun) };
}

function resultRow(ok, title, lim, note) {
  return h("li", { class: ok ? "ok" : "ko" }, icon(ok ? "check-circle" : "x-circle"),
    h("div", {}, h("b", {}, title), h("span", {}, `Límit: ${eur(lim)} l'any`), note && h("small", {}, note)));
}

function renderApte() {
  const data = state.ingressos;
  const out = $("#calc-result");
  const { membres, ing, mun, z } = calcul();
  $("#calc-zona").replaceChildren(mun && z
    ? h("span", { class: "zona" }, icon("pin"), `${mun}: zona ${z.zona}`, z.ptsh ? ` · ${PTSH[z.ptsh] || z.ptsh}` : "",
      state.oficines[mun]?.registre_propi ? h("b", {}, ` · Té registre propi: t'has d'inscriure a l'ajuntament.`) : "")
    : $("#calc").elements.municipi.value && !mun ? "Tria un municipi de la llista." : "");
  const reqIng = $("#req-ingressos");
  if (!data) { out.replaceChildren(h("p", { class: "small" }, "No s'han pogut carregar les taules d'ingressos.")); return; }
  if (!membres || ing == null || Number.isNaN(ing)) {
    out.replaceChildren(h("p", { class: "wait" }, icon("arrow"), "Respon les preguntes 1 i 2 per veure el resultat."));
    reqIng.className = "auto";
    reqIng.querySelector("span:last-child").replaceChildren(h("b", {}, "Ingressos: "), "respon les preguntes de dalt.");
    renderReq(null);
    return;
  }
  const [nou, d75, d13, ...antics] = data.seccions;
  const byV = (sec, v) => sec.blocs.find((b) => b.vegades === v);
  const adfa = z ? z.ptsh.startsWith("ADFA") : null;
  const vGeneral = adfa ? 5 : 5.5;
  const regs = [
    ["Règim especial", 2.5, "Els pisos més assequibles."],
    ["Règim general", vGeneral, adfa == null ? "Si el municipi és d'àrea de demanda forta, el límit és una mica més baix (5 vegades l'IRSC)." : null],
    ["Preu concertat", 6.5, "El preu és més alt que als altres règims."],
  ].map(([nom, v, note]) => ({ nom, v, note, lim: limit(byV(nou, v), membres) }));
  const oks = regs.filter((r) => ing <= r.lim);

  let head;
  if (oks.length === 3) head = ["ok", "check-circle", "Sí, pel que fa als ingressos pots optar a tots els règims."];
  else if (oks.length) head = ["mid", "check-circle", `Sí, pots optar a: ${oks.map((r) => r.nom.toLowerCase()).join(" i ")}.`];
  else head = ["ko", "x-circle", "Amb aquests ingressos superes els límits dels pisos protegits nous."];

  const older = (sec, label, cols) => {
    if (!sec || !z) return null;
    const rows = sec.blocs.map((b) => {
      const lim = limit(b, membres, z.zona);
      return lim == null ? null : resultRow(ing <= lim, b.titol.replace(/^[\d,]+ vegades (IRSC|IPREM) - /, "").replace(/^./, (c) => c.toUpperCase()), lim);
    });
    return h("details", { class: "fold" },
      h("summary", {}, h("span", { class: "fic" }, icon("building")), h("span", {}, h("b", {}, label), h("small", {}, `Zona ${z.zona}${cols}`)), icon("chevron")),
      h("div", { class: "fold-body" }, h("ul", { class: "res" }, rows)));
  };

  out.replaceChildren(...[
    h("div", { class: "verdict " + head[0] }, icon(head[1], "ic xl"), h("p", {}, head[2])),
    h("h3", { class: "sub-h" }, "Pisos nous (qualificats des del 27 de febrer de 2025)"),
    h("ul", { class: "res" }, regs.map((r) => resultRow(ing <= r.lim, r.nom, r.lim, r.note))),
    h("p", { class: "small" }, icon("info"), " Moltes promocions que surten ara encara són de pisos qualificats abans. Les bases de cada sorteig diuen quin límit s'aplica."),
    z ? null : h("p", { class: "small" }, icon("pin"), " Tria el municipi per veure també els límits dels pisos més antics, que depenen de la zona."),
    older(d75, "Pisos qualificats entre 2014 i febrer de 2025", " · Decret 75/2014"),
    older(d13, "Pisos qualificats entre 2010 i 2014", " · Decret 13/2010"),
    h("p", { class: "callout" }, icon("alert"), h("span", {}, "Això és una orientació. Alguns pisos de lloguer també demanen ", h("b", {}, "uns ingressos mínims"), ", i cada promoció pot tenir condicions pròpies.")),
    h("p", { class: "src" }, "Fonts: ", link(data.font, "taules d'ingressos de la Generalitat"), " i ", link(data.font_zones, "taula de municipis, zones i àrees"), `. Llegides el ${fmtDate(data.actualitzat)}.`)].filter(Boolean));
  const okAny = oks.length > 0;
  reqIng.className = "auto " + (okAny ? "done" : "no");
  reqIng.querySelector("span:last-child").replaceChildren(h("b", {}, "Ingressos: "),
    okAny ? `dins del límit (${oks[oks.length - 1].nom.toLowerCase()} o més).` : "superes els límits dels pisos protegits nous.");
  renderReq(okAny);
}

function renderReq(ingOk) {
  const a = apteState();
  document.querySelectorAll("#req-list input").forEach((c) => (c.checked = a.req.includes(c.value)));
  document.querySelectorAll("#doc-list input").forEach((c) => (c.checked = a.docs.includes(c.value)));
  document.querySelectorAll("#doc-cas input").forEach((c) => (c.checked = a.cas.includes(c.value)));
  const total = document.querySelectorAll("#req-list input").length;
  const fets = a.req.filter((k) => document.querySelector(`#req-list input[value="${k}"]`)).length;
  let msg;
  if (fets === total && ingOk) msg = h("div", { class: "verdict ok" }, icon("check-circle", "ic xl"), h("p", {}, "Sembla que compleixes els requisits. Ja et pots inscriure al Registre."));
  else if (ingOk === false) msg = h("div", { class: "verdict ko" }, icon("x-circle", "ic xl"), h("p", {}, "Pels ingressos, ara mateix no compliries els requisits per als pisos nous. Mira altres opcions a «Com funciona»."));
  else msg = h("p", { class: "progress" }, h("i", { style: `--w:${Math.round((100 * fets) / total)}%` }), `${fets} de ${total} requisits marcats${ingOk == null ? " · falta calcular els ingressos" : ""}`);
  $("#req-result").replaceChildren(msg);
  const extra = a.cas.flatMap((c) => DOC_EXTRA[c] || []);
  $("#doc-extra").replaceChildren(...extra.map(([k, txt]) => h("li", {}, h("label", {},
    h("input", { type: "checkbox", value: k, checked: a.docs.includes(k), onchange: (e) => toggleDoc(k, e.target.checked) }),
    h("span", { class: "tick" }, icon("check")), h("span", {}, txt)))));
}
function toggleDoc(k, on) {
  const d = apteState().docs.filter((x) => x !== k);
  saveApte({ docs: on ? [...d, k] : d });
}

function initApte() {
  const f = $("#calc");
  const p = perfil();
  if (!f.elements.municipi.value) f.elements.municipi.value = p.residencia || p.municipis[0] || "";
  f.addEventListener("input", renderApte);
  f.addEventListener("change", renderApte);
  $("#req-list").addEventListener("change", () => {
    saveApte({ req: [...document.querySelectorAll("#req-list input:checked")].map((c) => c.value) }); renderApte();
  });
  $("#doc-list").addEventListener("change", (e) => toggleDoc(e.target.value, e.target.checked));
  $("#doc-cas").addEventListener("change", () => {
    saveApte({ cas: [...document.querySelectorAll("#doc-cas input:checked")].map((c) => c.value) }); renderReq(null); renderApte();
  });
}

// ------------------------------------------------------------ avisos de desactualització
function renderAvisosWeb() {
  const box = $("#avisos-web");
  const parts = [];
  const tab = TABS.find((t) => !document.getElementById(t)?.hidden) || "inici";
  const act = state.meta.actualitzat;
  const hores = act ? (Date.now() - new Date(act)) / 36e5 : null;
  if (hores != null && hores > HORES_AVIS) {
    const greu = hores > HORES_GREU;
    const quan = hores < 48 ? `${Math.round(hores)} hores` : `${Math.round(hores / 24)} dies`;
    parts.push(h("p", { class: "callout" + (greu ? " danger" : "") }, icon("alert"), h("span", {},
      h("b", {}, `Fa ${quan} que les dades no s'actualitzen. `),
      "Pot faltar algun anunci o sorteig recent. Consulta també ", link("https://www.registresolicitants.cat/registre/", "la web oficial del Registre"), ".")));
  }
  const fonts = FONTS_DE[tab];
  if (fonts) {
    const pg = state.gencat.pagines || {};
    const canviades = fonts.map((k) => pg[k]).filter((p) => p?.canviat && p.canviat.slice(0, 10) > GUIA_REVISADA);
    if (canviades.length) {
      parts.push(h("p", { class: "callout" }, icon("refresh"), h("span", {},
        h("b", {}, "Una font oficial ha canviat i encara no hem revisat aquest text. "),
        "Pot ser que alguna informació d'aquesta pàgina no estigui al dia. Comprova-ho a: ",
        canviades.flatMap((p, i) => [i ? ", " : "", link(p.url, `${p.titol} (canvi del ${fmtDate(p.canviat)})`)]), ".")));
    } else {
      const d = new Date(GUIA_REVISADA + "T12:00:00");
      d.setMonth(d.getMonth() + MESOS_REVISIO);
      if (new Date() > d) parts.push(h("p", { class: "callout" }, icon("calendar"), h("span", {},
        h("b", {}, `Aquests textos es van revisar el ${fmtDate(GUIA_REVISADA)}. `), "Fa més de sis mesos: comprova els detalls importants a les fonts oficials que s'hi citen.")));
    }
  }
  box.replaceChildren(...parts);
  const rev = $("#revisades");
  if (rev) rev.textContent = fmtDate(GUIA_REVISADA);
  const exp = $("#exp-revisio");
  if (exp) exp.textContent = `Darrera revisió: ${fmtDate(GUIA_REVISADA)}.`;
}

function renderAll() { renderInici(); renderPerfil(); renderAnuncis(); renderProcs(); renderGuies(); renderApte(); renderAvisosWeb(); }



// ------------------------------------------------------------ idioma (Google Translate)
// La web és en català. Les altres llengües les tradueix Google Translate al navegador, només si
// la persona les tria (llavors el text de la pàgina s'envia a Google).
const LS_LANG = "rshpo.lang";
const LLENGUES = { ca: "Català", es: "Castellano", en: "English", ar: "العربية" };
const llengua = () => { try { return localStorage.getItem(LS_LANG) || "ca"; } catch { return "ca"; } };
function googCookie(l) {
  for (const d of ["", `; domain=${location.hostname}`, `; domain=.${location.hostname}`]) {
    document.cookie = l === "ca" ? `googtrans=; path=/${d}; expires=Thu, 01 Jan 1970 00:00:00 GMT` : `googtrans=/ca/${l}; path=/${d}`;
  }
}
function carregaTraductor() {
  if (window.gtInit) return;
  window.gtInit = () => new google.translate.TranslateElement({ pageLanguage: "ca", includedLanguages: "es,en,ar", autoDisplay: false }, "gt-el");
  const sc = document.createElement("script");
  sc.src = "https://translate.googleapis.com/translate_a/element.js?cb=gtInit";
  sc.onerror = () => { aplicaLlengua("ca"); alert("No s'ha pogut carregar el traductor de Google. / Could not load Google Translate."); };
  document.head.append(sc);
}
function aplicaLlengua(l) {
  document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
  $("#gt-avis").hidden = l === "ca";
  $("#lang-cur").textContent = LLENGUES[l] || "Català";
  for (const b of document.querySelectorAll(".lang-menu button")) b.setAttribute("aria-current", String(b.dataset.lang === l));
}
function triaLlengua(l) {
  const abans = llengua();
  try { localStorage.setItem(LS_LANG, l); } catch { /* res */ }
  googCookie(l);
  $(".lang").open = false;
  if (l === "ca") { if (abans !== "ca") location.reload(); return; }
  aplicaLlengua(l);
  const combo = document.querySelector(".goog-te-combo");
  if (combo) { combo.value = l; combo.dispatchEvent(new Event("change")); } else carregaTraductor();
}
function initLlengua() {
  for (const b of document.querySelectorAll(".lang-menu button")) b.addEventListener("click", () => triaLlengua(b.dataset.lang));
  document.addEventListener("click", (e) => { const d = $(".lang"); if (d.open && !d.contains(e.target)) d.open = false; });
  const l = llengua();
  aplicaLlengua(l);
  if (l !== "ca") { googCookie(l); carregaTraductor(); }
}
initLlengua();

// ------------------------------------------------------------ avisos push
const LS_PUSH = "rshpo.push";
const pushOn = () => { try { return localStorage.getItem(LS_PUSH) === "1"; } catch { return false; } };
const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let pushMsg = "";
function b64ToBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
async function pushApi(path, body) {
  const r = await fetch(CFG.avisosUrl.replace(/\/$/, "") + path, body
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {});
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json();
}
async function syncPush(sub) {
  const p = perfil();
  await pushApi("/subscribe", { subscription: sub.toJSON(), municipis: p.municipis, modalitats: p.modalitats, seguits: p.seguits });
}
let syncTimer = null;
function schedulePushSync() {
  if (!CFG.avisosUrl || !pushOn() || !pushSupported()) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) await syncPush(sub);
    } catch { /* es tornarà a provar al proper canvi */ }
  }, 800);
}
async function activarAvisos() {
  pushMsg = "";
  if (!("Notification" in window)) { pushMsg = "Aquest navegador no admet notificacions."; return renderPushState(); }
  if (isIOS() && !standalone()) {
    pushMsg = "A l'iPhone, primer has d'instal·lar l'app a la pantalla d'inici i obrir-la des d'allà.";
    renderPushState(); return showTab("installa", true);
  }
  let perm = Notification.permission;
  try { if (perm === "default") perm = await Notification.requestPermission(); } catch { /* res */ }
  if (perm !== "granted") { pushMsg = perm === "denied" ? "Has blocat les notificacions. Les pots tornar a permetre a la configuració del navegador." : ""; return renderPushState(); }
  if (!CFG.avisosUrl || !pushSupported()) { renderPushState(); return; } // només avisos en obrir l'app
  try {
    $("#notif-btn").disabled = true;
    const reg = await navigator.serviceWorker.ready;
    const { publicKey } = await pushApi("/vapid");
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
    await syncPush(sub);
    try { localStorage.setItem(LS_PUSH, "1"); } catch { /* res */ }
  } catch (err) {
    console.error(err);
    pushMsg = "No s'han pogut activar els avisos. Torna-ho a provar més tard.";
  } finally { $("#notif-btn").disabled = false; }
  renderPushState();
}
async function desactivarAvisos() {
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await pushApi("/unsubscribe", { endpoint: sub.endpoint }).catch(() => {});
      await sub.unsubscribe();
    }
  } catch { /* res */ }
  try { localStorage.removeItem(LS_PUSH); } catch { /* res */ }
  pushMsg = "Avisos desactivats. Hem esborrat les teves dades del servidor d'avisos.";
  renderPushState();
}
function renderPushState() {
  const remot = !!CFG.avisosUrl && pushSupported();
  const on = remot && pushOn() && Notification.permission === "granted";
  const local = !remot && "Notification" in window && Notification.permission === "granted";
  const p = perfil();
  let st = pushMsg;
  if (!st) {
    if (on) st = p.municipis.length || p.seguits.length
      ? `Avisos activats per a: ${[...p.municipis, ...(p.seguits.length ? [`${p.seguits.length} sorteigs que segueixes`] : [])].join(", ")}. T'arribaran encara que tinguis l'app tancada.`
      : "Avisos activats, però encara no has triat cap municipi. Afegeix-ne a dalt.";
    else if (local) st = "Notificacions activades: t'avisarem de les novetats quan obris l'app.";
    else if ("Notification" in window && Notification.permission === "denied") st = "Has blocat les notificacions per a aquest lloc.";
    else if (!("Notification" in window)) st = "Aquest navegador no admet notificacions.";
  }
  $("#notif-state").textContent = st;
  $("#notif-btn").hidden = on || local || !("Notification" in window) || Notification.permission === "denied";
  $("#notif-btn").textContent = remot ? "Activa els avisos" : "Activa les notificacions";
  $("#push-off").hidden = !on;
  $("#push-privacy").hidden = !remot;
  const exp = $("#exp-avisos");
  if (exp && CFG.avisosUrl) {
    exp.className = "si";
    exp.querySelector("use").setAttribute("href", "#i-check-circle");
    exp.querySelector("span").replaceChildren(h("b", {}, "Els avisos poden arribar amb l'app tancada"), " si els actives al perfil. Poden tardar unes hores i el mòbil els pot silenciar (estalvi de bateria, mode no molestar): no hi confiïs per a terminis urgents.");
  }
}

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
    const [anuncis, procs, events, gencat, meta, municipis, oficines, ingressos] = await Promise.all([
      getJSON("anuncis"), getJSON("procediments"), getJSON("esdeveniments"), getJSON("generalitat", {}),
      getJSON("meta", {}), getJSON("municipis"), getJSON("oficines", {}), getJSON("ingressos", null)]);
    Object.assign(state, { anuncis, procs, events, gencat, meta, oficines, ingressos });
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
  $("#notif-btn").addEventListener("click", activarAvisos);
  $("#push-off").addEventListener("click", desactivarAvisos);

  initApte();
  renderAll();
  notifyNew();
}

// ------------------------------------------------------------ instal·lació
let installEvt = null;
const standalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
function renderInstall() {
  const inst = standalone();
  $("#install-ok").hidden = !inst;
  $("#install-direct").hidden = inst || !installEvt;
  $("#install-banner").hidden = inst;
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  $("#os-ios").classList.toggle("mine", ios);
  $("#os-android").classList.toggle("mine", android);
  if (ios) $("#os-ios").parentElement.prepend($("#os-ios"));
}
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; renderInstall(); });
window.addEventListener("appinstalled", () => { installEvt = null; renderInstall(); });
$("#install-btn").addEventListener("click", async () => {
  if (!installEvt) return;
  installEvt.prompt();
  try { await installEvt.userChoice; } catch { /* res */ }
  installEvt = null; renderInstall();
});
renderInstall();

showTab(location.hash.slice(1) || "inici");
// El navegador salta a l'element del #fragment en acabar de carregar; volem començar a dalt de tot.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.addEventListener("load", () => setTimeout(() => { if (window.scrollY < 400) window.scrollTo(0, 0); }, 0));
if ("serviceWorker" in navigator) {
  // Si un service worker vell controlava la pàgina, recarrega un sol cop quan el nou pren el control.
  const teniaControl = !!navigator.serviceWorker.controller;
  let recarregat = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (teniaControl && !recarregat) { recarregat = true; location.reload(); }
  });
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((r) => r.update()).catch(() => {});
}
init();

// Comptador de visites anònim (Cloudflare Web Analytics, sense galetes). Només si hi ha token.
(function analitica() {
  const token = (window.RSHPO_CONFIG || {}).analyticsToken;
  if (!token) return;
  const sc = document.createElement("script");
  sc.defer = true;
  sc.src = "https://static.cloudflareinsights.com/beacon.min.js";
  sc.setAttribute("data-cf-beacon", JSON.stringify({ token }));
  document.body.appendChild(sc);
  const nota = document.getElementById("analitica-nota");
  if (nota) nota.hidden = false;
})();
}
