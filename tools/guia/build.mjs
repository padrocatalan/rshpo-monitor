// Genera web/guia/guia-{ca,es,en,ar}.pdf a partir de textos.mjs.
// Ús: cd tools/guia && npm install && node build.mjs   (cal Playwright amb Chromium)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { LLENGUES } from "./textos.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const AQUI = dirname(fileURLToPath(import.meta.url));
const WEB = join(AQUI, "..", "..", "web");
const OUT = join(WEB, "guia");
mkdirSync(OUT, { recursive: true });

const font = (p) => readFileSync(require.resolve(p)).toString("base64");
const web = (f) => readFileSync(join(WEB, "fonts", f)).toString("base64");
const FONTS = `
@font-face { font-family: G; font-weight: 400; src: url(data:font/woff2;base64,${web("atkinson-hyperlegible-next-latin-400-normal.woff2")}) format("woff2"); unicode-range: U+0000-00FF, U+2000-206F, U+20AC; }
@font-face { font-family: G; font-weight: 700; src: url(data:font/woff2;base64,${web("atkinson-hyperlegible-next-latin-700-normal.woff2")}) format("woff2"); unicode-range: U+0000-00FF, U+2000-206F, U+20AC; }
@font-face { font-family: G; font-weight: 400; src: url(data:font/woff2;base64,${web("atkinson-hyperlegible-next-latin-ext-400-normal.woff2")}) format("woff2"); unicode-range: U+0100-02AF; }
@font-face { font-family: G; font-weight: 700; src: url(data:font/woff2;base64,${web("atkinson-hyperlegible-next-latin-ext-700-normal.woff2")}) format("woff2"); unicode-range: U+0100-02AF; }
@font-face { font-family: GA; font-weight: 400; src: url(data:font/woff2;base64,${font("@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-400-normal.woff2")}) format("woff2"); }
@font-face { font-family: GA; font-weight: 700; src: url(data:font/woff2;base64,${font("@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-700-normal.woff2")}) format("woff2"); }`;

const LOGO = readFileSync(join(WEB, "icon.svg"), "utf8");
const REVISAT = readFileSync(join(WEB, "app.js"), "utf8").match(/GUIA_REVISADA\s*=\s*"([\d-]+)"/)[1];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const ltr = (s) => `<span dir="ltr">${esc(s)}</span>`;
const data = (lang) => new Date(REVISAT + "T12:00:00").toLocaleDateString(
  { ca: "ca-ES", es: "es-ES", en: "en-GB", ar: "ar-u-nu-latn" }[lang], { day: "numeric", month: "long", year: "numeric" });

function html(lang) {
  const T = LLENGUES[lang];
  const sec = (t, cos, cls = "") => `<section class="${cls}"><h2>${esc(t)}</h2>${cos}</section>`;
  const dl = (items) => `<ul class="dl">${items.map(([a, b]) => `<li><b>${esc(a)}</b> ${esc(b)}</li>`).join("")}</ul>`;
  const ul = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>`; // admet <b>
  return `<!DOCTYPE html><html lang="${lang}" dir="${T.dir}"><head><meta charset="utf-8"><title>${esc(T.titol)}</title>
<style>${FONTS}
@page { size: A4; margin: 14mm 15mm 16mm; }
:root { --persiana: #1d5a41; --ocre: #f2c230; --tinta: #1f2320; --gris: #4d554f; --ratlla: #c9cec3; --paret: #e9ece4; }
* { box-sizing: border-box; }
body { margin: 0; font: 10.6pt/1.5 ${lang === "ar" ? "GA, G" : "G"}, sans-serif; color: var(--tinta); }
${lang === "ar" ? "body { font-size: 10.8pt; line-height: 1.65; }" : ""}
header { display: flex; gap: 14px; align-items: center; padding: 0 0 10px; border-bottom: 3px solid var(--persiana); }
header svg { width: 54px; height: 54px; flex: none; border-radius: 12px; }
h1 { margin: 0; font-size: 25pt; line-height: 1.02; letter-spacing: -.01em; color: var(--persiana); }
header p { margin: 4px 0 0; font-size: 11pt; }
.avis { margin: 10px 0 4px; padding: 7px 10px; border: 1.5px dashed var(--ratlla); border-radius: 6px; color: var(--gris); font-size: 8.8pt; }
h2 { font-size: 13pt; color: var(--tinta); margin: 15px 0 6px; padding-bottom: 3px; border-bottom: 2px solid var(--tinta); break-after: avoid; }
section { break-inside: avoid-page; }
ul, ol { margin: 0; padding-inline-start: 18px; }
li { margin: 2px 0; }
li::marker { color: var(--persiana); }
b { font-weight: 700; }
.marca b { background: linear-gradient(#f6d56b, #f6d56b) no-repeat 0 88% / 100% 42%; }
.dsub { margin: 6px 0 2px; font-weight: 700; }
ul.dl { list-style: none; padding: 0; }
ul.dl li { padding: 4px 0; border-bottom: 1px solid var(--ratlla); margin: 0; }
ul.dl li:last-child { border-bottom: 0; }
ul.dl b { background: none; color: var(--persiana); }
ol.passos { list-style: none; padding: 0; margin: 0; }
ol.passos li { position: relative; margin: 0; padding: 0 0 10px 40px; min-height: 30px; }
[dir=rtl] ol.passos li { padding: 0 40px 10px 0; }
ol.passos .n { position: absolute; inset-inline-start: 0; top: 0; width: 26px; height: 26px; border-radius: 50%; background: var(--persiana); color: #fff; font-weight: 700; font-size: 11pt; display: grid; place-items: center; }
ol.passos li:not(:last-child)::before { content: ""; position: absolute; inset-inline-start: 12px; top: 26px; bottom: 0; width: 2.5px; background: var(--persiana); }
ol.passos b { display: block; font-size: 11.2pt; background: none; }
ol.steps { padding: 0; list-style: none; counter-reset: s; columns: 2; column-gap: 18px; }
ol.steps li { counter-increment: s; break-inside: avoid; padding-inline-start: 26px; position: relative; }
ol.steps li::before { content: counter(s); position: absolute; inset-inline-start: 0; top: 1px; width: 18px; height: 18px; border-radius: 50%; background: var(--persiana); color: #fff; font-size: 8pt; font-weight: 700; display: grid; place-items: center; }
ol.steps b { background: none; }
table { width: 100%; border-collapse: collapse; font-size: 9.6pt; }
th, td { text-align: start; padding: 5px 7px; border-bottom: 1px solid var(--ratlla); vertical-align: top; }
th { border-bottom: 2px solid var(--tinta); }
td b { color: var(--persiana); }
.nota { font-size: 9pt; color: var(--gris); margin: 4px 0 0; }
.dos { display: grid; grid-template-columns: 1fr 1fr; gap: 0 18px; }
.peu { display: flex; gap: 14px; align-items: center; margin-top: 12px; padding: 10px 12px; border: 2px dashed var(--tinta); border-radius: 8px; break-inside: avoid; }
.peu svg { width: 92px; height: 92px; flex: none; }
.peu .url { font-weight: 700; color: var(--persiana); font-size: 11pt; }
.links { list-style: none; padding: 0; font-size: 9.6pt; }
.links b { background: none; }
.links span[dir=ltr] { color: var(--persiana); }
.web { margin: 10px 0 0; font-size: 10.6pt; }
.web .url { font-weight: 700; color: var(--persiana); }
.credits { margin-top: 10px; font-size: 8.2pt; color: var(--gris); }
</style></head><body>
<header>${LOGO}<div><h1>${esc(T.titol)}</h1><p>${esc(T.subtitol)}</p></div></header>
<p class="avis">${esc(T.noOficial)}${T.traduccio ? " " + esc(T.traduccio) : ""} ${esc(T.revisat)} ${data(lang)}.</p>
${sec(T.passos.t, `<ol class="passos">${T.passos.items.map(([a, b], i) => `<li><span class="n">${i + 1}</span><b>${esc(a)}</b>${esc(b)}</li>`).join("")}</ol>`)}
${sec(T.tipus.t, dl(T.tipus.items))}
${sec(T.registre.t, ul(T.registre.items), "marca")}
<div class="dos">
${sec(T.requisits.t, `<p class="nota" style="margin:0 0 4px">${esc(T.requisits.intro)}</p>${ul(T.requisits.items.map(esc))}`)}
${sec(T.documents.t, `<p class="dsub">${esc(T.documents.sub)}</p>${ul(T.documents.items.map((x) => esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')))}<p class="dsub">${esc(T.documents.siT)}</p>${ul(T.documents.si.map(([a, b]) => `<b>${esc(a)}:</b> ${esc(b)}`))}<p class="nota">${esc(T.documents.nota)}</p>`)}
</div>
${sec(T.regims.t, `<table><thead><tr>${T.regims.cap.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${T.regims.files.map((r) => `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td></tr>`).join("")}</tbody></table><p class="nota">${esc(T.regims.nota)}</p>`)}
${sec(T.modalitats.t, dl(T.modalitats.items))}
${sec(T.adjudicacio.t, `<ol class="steps">${T.adjudicacio.items.map(([a, b]) => `<li><b>${esc(a)}.</b> ${esc(b)}</li>`).join("")}</ol>`)}
${sec(T.inscrit.t, ul(T.inscrit.items))}
${sec(T.on.t, `<ul class="links">${T.on.items.map(([a, b]) => `<li><b>${esc(a)}:</b> ${/^(https?:|[a-z]+\.gencat)/.test(b) ? ltr(b) : esc(b)}</li>`).join("")}</ul>`)}
<p class="credits">${esc(T.normativa)}<br>${esc(T.credits)}</p>
</body></html>`;
}

const browser = await chromium.launch();
const page = await browser.newPage();
for (const lang of Object.keys(LLENGUES)) {
  await page.setContent(html(lang), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const T = LLENGUES[lang];
  await page.pdf({
    path: join(OUT, `guia-${lang}.pdf`), format: "A4", printBackground: true,
    displayHeaderFooter: true, headerTemplate: "<span></span>",
    footerTemplate: `<div style="font:7pt sans-serif;color:#4d554f;width:100%;text-align:center">${esc(T.titol)} · ${T.pagina} <span class="pageNumber"></span>/<span class="totalPages"></span></div>`,
    margin: { top: "14mm", bottom: "16mm", left: "15mm", right: "15mm" },
  });
  if (process.argv.includes("--html")) writeFileSync(join(AQUI, `guia-${lang}.html`), html(lang));
  console.log("guia-" + lang + ".pdf");
}
await browser.close();
