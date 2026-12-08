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
const FONTS = `
@font-face { font-family: G; font-weight: 400; src: url(data:font/woff2;base64,${font("@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff2")}) format("woff2"); }
@font-face { font-family: G; font-weight: 700; src: url(data:font/woff2;base64,${font("@fontsource/noto-sans/files/noto-sans-latin-700-normal.woff2")}) format("woff2"); }
@font-face { font-family: GA; font-weight: 400; src: url(data:font/woff2;base64,${font("@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-400-normal.woff2")}) format("woff2"); }
@font-face { font-family: GA; font-weight: 700; src: url(data:font/woff2;base64,${font("@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-700-normal.woff2")}) format("woff2"); }`;

const SITE = readFileSync(join(WEB, "qr.txt"), "utf8").trim();
const QR = readFileSync(join(WEB, "qr.svg"), "utf8").replace(/<\?xml[^>]*>/, "");
const LOGO = readFileSync(join(WEB, "icon.svg"), "utf8");
const REVISAT = readFileSync(join(WEB, "app.js"), "utf8").match(/GUIA_REVISADA\s*=\s*"([\d-]+)"/)[1];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const ltr = (s) => `<span dir="ltr">${esc(s)}</span>`;
const data = (lang) => new Date(REVISAT + "T12:00:00").toLocaleDateString(
  { ca: "ca-ES", es: "es-ES", en: "en-GB", ar: "ar-u-nu-latn" }[lang], { day: "numeric", month: "long", year: "numeric" });

function html(lang) {
  const T = LLENGUES[lang];
  const sec = (t, cos) => `<section><h2>${esc(t)}</h2>${cos}</section>`;
  const dl = (items) => `<ul class="dl">${items.map(([a, b]) => `<li><b>${esc(a)}</b> ${esc(b)}</li>`).join("")}</ul>`;
  const ul = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>`; // admet <b>
  return `<!DOCTYPE html><html lang="${lang}" dir="${T.dir}"><head><meta charset="utf-8"><title>${esc(T.titol)}</title>
<style>${FONTS}
@page { size: A4; margin: 14mm 15mm 16mm; }
* { box-sizing: border-box; }
body { margin: 0; font: 10.2pt/1.45 ${lang === "ar" ? "GA, G" : "G"}, sans-serif; color: #1c1917; }
${lang === "ar" ? "body { font-size: 10.6pt; line-height: 1.6; }" : ""}
header { display: flex; gap: 14px; align-items: center; padding: 14px 18px; border-radius: 10px; color: #fff;
  background: linear-gradient(120deg, #1f7a45, #14532d 60%, #0b3a1f); border-bottom: 4px solid #f59e0b; }
header svg { width: 52px; height: 52px; flex: none; border-radius: 12px; box-shadow: 0 0 0 2px #fff; }
h1 { margin: 0; font-size: 20pt; line-height: 1.1; text-transform: uppercase; letter-spacing: .02em; }
header p { margin: 3px 0 0; font-size: 10.5pt; opacity: .92; }
.avis { margin: 10px 0 4px; padding: 7px 10px; border-radius: 8px; background: #fef3c7; color: #78350f; font-size: 8.8pt; }
h2 { font-size: 12.5pt; color: #14532d; margin: 14px 0 5px; padding-bottom: 3px; border-bottom: 1.5px solid #d6d3d1; break-after: avoid; }
section { break-inside: avoid-page; }
section.llarga { break-inside: auto; }
ul, ol { margin: 0; padding-inline-start: 18px; }
li { margin: 2px 0; }
ul.dl { list-style: none; padding: 0; }
ul.dl li { padding-inline-start: 12px; border-inline-start: 3px solid #bbf7d0; margin: 4px 0; }
ol.passos { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
ol.passos li { margin: 0; padding: 8px 10px; border-radius: 8px; background: #f1f0ec; font-size: 9.2pt; }
ol.passos b { display: block; font-size: 10pt; color: #14532d; }
ol.passos .n { display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: #14532d; color: #fff; font-weight: 700; font-size: 9pt; margin-bottom: 4px; }
ol.steps { padding: 0; list-style: none; counter-reset: s; columns: 2; column-gap: 18px; }
ol.steps li { counter-increment: s; break-inside: avoid; padding-inline-start: 24px; position: relative; }
ol.steps li::before { content: counter(s); position: absolute; inset-inline-start: 0; top: 1px; width: 17px; height: 17px; border-radius: 50%; background: #f59e0b; color: #fff; font-size: 8pt; font-weight: 700; display: grid; place-items: center; }
table { width: 100%; border-collapse: collapse; font-size: 9.4pt; }
th, td { text-align: start; padding: 4px 7px; border-bottom: 1px solid #e7e5e0; vertical-align: top; }
th { background: #f1f0ec; }
.nota { font-size: 8.8pt; color: #57534e; margin: 4px 0 0; }
.dos { display: grid; grid-template-columns: 1fr 1fr; gap: 0 18px; }
.peu { display: flex; gap: 14px; align-items: center; margin-top: 12px; padding: 10px 12px; border: 1.5px solid #14532d; border-radius: 10px; break-inside: avoid; }
.peu svg { width: 92px; height: 92px; flex: none; }
.peu .url { font-weight: 700; color: #14532d; font-size: 10.5pt; }
.links { list-style: none; padding: 0; font-size: 9.2pt; }
.links span[dir=ltr] { color: #166534; }
.credits { margin-top: 10px; font-size: 8pt; color: #57534e; }
</style></head><body>
<header>${LOGO}<div><h1>${esc(T.titol)}</h1><p>${esc(T.subtitol)}</p></div></header>
<p class="avis">${esc(T.noOficial)}${T.traduccio ? " " + esc(T.traduccio) : ""} ${esc(T.revisat)} ${data(lang)}.</p>
${sec(T.passos.t, `<ol class="passos">${T.passos.items.map(([a, b], i) => `<li><span class="n">${i + 1}</span><b>${esc(a)}</b>${esc(b)}</li>`).join("")}</ol>`)}
${sec(T.tipus.t, dl(T.tipus.items))}
${sec(T.registre.t, ul(T.registre.items))}
<div class="dos">
${sec(T.requisits.t, `<p class="nota" style="margin:0 0 4px">${esc(T.requisits.intro)}</p>${ul(T.requisits.items.map(esc))}`)}
${sec(T.documents.t, `${ul(T.documents.items.map(esc))}<p class="nota">${esc(T.documents.nota)}</p>`)}
</div>
${sec(T.regims.t, `<table><thead><tr>${T.regims.cap.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${T.regims.files.map((r) => `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td></tr>`).join("")}</tbody></table><p class="nota">${esc(T.regims.nota)}</p>`)}
${sec(T.modalitats.t, dl(T.modalitats.items))}
${sec(T.adjudicacio.t, `<ol class="steps">${T.adjudicacio.items.map(([a, b]) => `<li><b>${esc(a)}.</b> ${esc(b)}</li>`).join("")}</ol>`)}
${sec(T.inscrit.t, ul(T.inscrit.items))}
${sec(T.on.t, `<ul class="links">${T.on.items.map(([a, b]) => `<li><b>${esc(a)}:</b> ${/^(https?:|[a-z]+\.gencat)/.test(b) ? ltr(b) : esc(b)}</li>`).join("")}</ul>
<div class="peu">${QR}<div><div>${esc(T.on.web)}</div><div class="url">${ltr(SITE)}</div></div></div>`)}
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
    footerTemplate: `<div style="font:7pt sans-serif;color:#78716c;width:100%;text-align:center">${esc(T.titol)} · ${T.pagina} <span class="pageNumber"></span>/<span class="totalPages"></span></div>`,
    margin: { top: "14mm", bottom: "16mm", left: "15mm", right: "15mm" },
  });
  if (process.argv.includes("--html")) writeFileSync(join(AQUI, `guia-${lang}.html`), html(lang));
  console.log("guia-" + lang + ".pdf");
}
await browser.close();
