// Infografia d'una pàgina A4 (ca, es, en, ar): web/guia/infografia-{lang}.pdf
// Ús: cd tools/guia && npm install && node infografia.mjs   (cal Playwright amb Chromium)
// El català és l'original; el castellà, l'anglès i l'àrab són traduccions fetes amb IA (Claude)
// que convé que revisi una persona nativa. Si canvia la guia, revisa també aquests textos.
import { readFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const AQUI = dirname(fileURLToPath(import.meta.url));
const WEB = join(AQUI, "..", "..", "web");
const OUT = join(WEB, "guia");
mkdirSync(OUT, { recursive: true });

const REVISAT = readFileSync(join(WEB, "app.js"), "utf8").match(/GUIA_REVISADA\s*=\s*"([\d-]+)"/)[1];
const LOGO = readFileSync(join(WEB, "icon.svg"), "utf8");
const INDEX = readFileSync(join(WEB, "index.html"), "utf8");
const icona = (id) => {
  const m = INDEX.match(new RegExp(`<symbol id="i-${id}" viewBox="([^"]+)"[^>]*>([\\s\\S]*?)</symbol>`));
  return `<svg class="ic" viewBox="${m[1]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${m[2]}</svg>`;
};
const font = (p) => readFileSync(require.resolve(p)).toString("base64");
const web = (f) => readFileSync(join(WEB, "fonts", f)).toString("base64");
const FONTS = `
@font-face { font-family: G; font-weight: 400; src: url(data:font/woff2;base64,${web("atkinson-hyperlegible-next-latin-400-normal.woff2")}) format("woff2"); unicode-range: U+0000-00FF, U+2000-206F, U+20AC; }
@font-face { font-family: G; font-weight: 700; src: url(data:font/woff2;base64,${web("atkinson-hyperlegible-next-latin-700-normal.woff2")}) format("woff2"); unicode-range: U+0000-00FF, U+2000-206F, U+20AC; }
@font-face { font-family: G; font-weight: 400; src: url(data:font/woff2;base64,${web("atkinson-hyperlegible-next-latin-ext-400-normal.woff2")}) format("woff2"); unicode-range: U+0100-02AF; }
@font-face { font-family: G; font-weight: 700; src: url(data:font/woff2;base64,${web("atkinson-hyperlegible-next-latin-ext-700-normal.woff2")}) format("woff2"); unicode-range: U+0100-02AF; }
@font-face { font-family: GA; font-weight: 400; src: url(data:font/woff2;base64,${font("@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-400-normal.woff2")}) format("woff2"); }
@font-face { font-family: GA; font-weight: 700; src: url(data:font/woff2;base64,${font("@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-700-normal.woff2")}) format("woff2"); }`;

// Textos. **així** = marcat amb retolador (terminis i xifres clau).
const T = {
  ca: {
    dir: "ltr", locale: "ca-ES",
    titol: "Com demanar un pis protegit",
    sub: "A Catalunya, en 4 passos",
    passos: [
      ["check-circle", "Mira si hi pots optar", ["Vius a Catalunya i ets major d'edat.", "No tens cap pis en propietat.", "Els ingressos de casa no passen d'un màxim (taules a habitatge.gencat.cat)."]],
      ["edit", "Inscriu-te al Registre", ["És gratis. Ho pots fer quan vulguis, per internet o a l'oficina d'habitatge.", "Tria els municipis on vols viure.", "La inscripció dura **2 anys**: renova-la abans que caduqui."]],
      ["dice", "Espera el sorteig", ["Només hi entres si ja estaves inscrit/a quan comença.", "Mira si surts a la llista. Si no hi ets, tens **10 dies hàbils** per reclamar.", "El dia del sorteig surt una llista per ordre."]],
      ["key", "Si et toca", ["Porta els papers en **10 dies hàbils**.", "Signa el contracte.", "Tens **3 mesos** per anar-hi a viure."]],
    ],
    docsT: "Què has de preparar",
    docs: ["DNI o NIE de totes les persones", "Certificat d'empadronament", "Declaració de la renda o certificat d'ingressos", "Llibre de família o prova que viviu junts"],
    impT: "Molt important",
    imp: [["alert", "Si renuncies a un pis sense motiu, estaràs **5 anys** sense poder-te inscriure."], ["user", "Ningú et demanarà contrasenyes ni diners per telèfon o missatge."], ["home", "Si pots perdre el pis on vius, ves de seguida als serveis socials de l'ajuntament."]],
    onT: "On t'ajuden",
    on: [["pin", "__Per inscriure't:__ l'oficina local d'habitatge o l'Oficina Comarcal d'Habitatge del teu consell comarcal"], ["phone", "__Informació:__ Agència de l'Habitatge, telèfon **012** i habitatge.gencat.cat"], ["file", "__Quina oficina et toca?__ registresolicitants.cat, apartat «Cita prèvia»"]],
    peu: (d) => `Eina ciutadana, no oficial. La informació vàlida és la de registresolicitants.cat. Revisat el ${d}. Elaborat amb intel·ligència artificial (Claude, d'Anthropic) per a PACAgraf. CC BY-SA 4.0.`,
  },
  es: {
    dir: "ltr", locale: "es-ES",
    titol: "Cómo pedir un piso protegido",
    sub: "En Cataluña, en 4 pasos",
    passos: [
      ["check-circle", "Mira si puedes optar", ["Vives en Cataluña y eres mayor de edad.", "No tienes ningún piso en propiedad.", "Los ingresos de casa no pasan de un máximo (tablas en habitatge.gencat.cat)."]],
      ["edit", "Inscríbete en el Registro", ["Es gratis. Puedes hacerlo cuando quieras, por internet o en la oficina de vivienda.", "Elige los municipios donde quieres vivir.", "La inscripción dura **2 años**: renuévala antes de que caduque."]],
      ["dice", "Espera el sorteo", ["Solo entras si ya estabas inscrito/a cuando empieza.", "Mira si sales en la lista. Si no estás, tienes **10 días hábiles** para reclamar.", "El día del sorteo sale una lista por orden."]],
      ["key", "Si te toca", ["Lleva los papeles en **10 días hábiles**.", "Firma el contrato.", "Tienes **3 meses** para ir a vivir allí."]],
    ],
    docsT: "Qué tienes que preparar",
    docs: ["DNI o NIE de todas las personas", "Certificado de empadronamiento", "Declaración de la renta o certificado de ingresos", "Libro de familia o prueba de que vivís juntos"],
    impT: "Muy importante",
    imp: [["alert", "Si renuncias a un piso sin motivo, estarás **5 años** sin poder inscribirte."], ["user", "Nadie te pedirá contraseñas ni dinero por teléfono o mensaje."], ["home", "Si puedes perder el piso donde vives, ve enseguida a los servicios sociales del ayuntamiento."]],
    onT: "Dónde te ayudan",
    on: [["pin", "__Para inscribirte:__ la oficina local de vivienda o la Oficina Comarcal de Vivienda de tu consejo comarcal"], ["phone", "__Información:__ Agència de l'Habitatge, teléfono **012** y habitatge.gencat.cat"], ["file", "__¿Qué oficina te toca?__ registresolicitants.cat, apartado «Cita prèvia»"]],
    peu: (d) => `Herramienta ciudadana, no oficial. La información válida es la de registresolicitants.cat. Revisado el ${d}. Hecho con inteligencia artificial (Claude, de Anthropic) para PACAgraf. Traducción automática del original en catalán. CC BY-SA 4.0.`,
  },
  en: {
    dir: "ltr", locale: "en-GB",
    titol: "How to apply for protected housing",
    sub: "In Catalonia, in 4 steps",
    passos: [
      ["check-circle", "Check if you qualify", ["You live in Catalonia and are over 18.", "You don't own a home.", "Your household income is below a limit (tables at habitatge.gencat.cat)."]],
      ["edit", "Sign up for the Register", ["It's free. Do it whenever you like, online or at the housing office.", "Choose the towns where you want to live.", "Registration lasts **2 years**: renew it before it expires."]],
      ["dice", "Wait for the draw", ["You only take part if you were already registered when it starts.", "Check if you're on the list. If not, you have **10 working days** to object.", "On the day of the draw, a ranked list is published."]],
      ["key", "If you're selected", ["Hand in your documents within **10 working days**.", "Sign the contract.", "You have **3 months** to move in."]],
    ],
    docsT: "What to prepare",
    docs: ["DNI or NIE (ID) of everyone", "Certificate of residence (empadronament)", "Tax return or proof of income", "Family book or proof that you live together"],
    impT: "Very important",
    imp: [["alert", "If you turn a home down without good reason, you can't register again for **5 years**."], ["user", "Nobody will ask you for passwords or money by phone or message."], ["home", "If you may lose your home, go straight away to the town council's social services."]],
    onT: "Where to get help",
    on: [["pin", "__To register:__ your local housing office or the County Housing Office of your county council (consell comarcal)"], ["phone", "__Information:__ Catalan Housing Agency, phone **012** and habitatge.gencat.cat"], ["file", "__Which office is yours?__ registresolicitants.cat, \"Cita prèvia\" section"]],
    peu: (d) => `Citizen-run, unofficial tool. The official information is at registresolicitants.cat. Reviewed on ${d}. Made with artificial intelligence (Claude, by Anthropic) for PACAgraf. Machine translation of the Catalan original. CC BY-SA 4.0.`,
  },
  ar: {
    dir: "rtl", locale: "ar-u-nu-latn",
    titol: "كيف تطلب سكنًا محميًا",
    sub: "في كتالونيا، في 4 خطوات",
    passos: [
      ["check-circle", "تحقّق مما إذا كنت مؤهلًا", ["تعيش في كتالونيا وعمرك 18 سنة أو أكثر.", "لا تملك أي مسكن.", "دخل الأسرة لا يتجاوز حدًا أقصى (الجداول على habitatge.gencat.cat)."]],
      ["edit", "سجّل في السجل", ["التسجيل مجاني. يمكنك القيام به متى شئت، عبر الإنترنت أو في مكتب السكن.", "اختر البلديات التي تريد العيش فيها.", "يدوم التسجيل **سنتين**: جدّده قبل انتهائه."]],
      ["dice", "انتظر القرعة", ["لا تشارك إلا إذا كنت مسجّلًا عند بدء الإجراء.", "تحقّق من ظهور اسمك في القائمة. إن لم يظهر، لديك **10 أيام عمل** للاعتراض.", "يوم القرعة تُنشر قائمة مرتبة."]],
      ["key", "إذا تم اختيارك", ["قدّم الوثائق خلال **10 أيام عمل**.", "وقّع العقد.", "لديك **3 أشهر** للانتقال إليه."]],
    ],
    docsT: "ما الذي يجب أن تجهّزه",
    docs: ["DNI أو NIE لجميع الأشخاص", "شهادة الإقامة (empadronament)", "التصريح الضريبي أو شهادة الدخل", "دفتر العائلة أو ما يثبت أنكم تعيشون معًا"],
    impT: "مهم جدًا",
    imp: [["alert", "إذا رفضت مسكنًا دون سبب، لن تتمكن من التسجيل لمدة **5 سنوات**."], ["user", "لن يطلب منك أحد كلمات مرور أو مالًا عبر الهاتف أو الرسائل."], ["home", "إذا كنت معرّضًا لفقدان مسكنك، توجّه فورًا إلى الخدمات الاجتماعية في البلدية."]],
    onT: "أين تجد المساعدة",
    on: [["pin", "__للتسجيل:__ مكتب السكن المحلي أو مكتب السكن التابع للمجلس المحلي للمنطقة (consell comarcal)"], ["phone", "__للمعلومات:__ وكالة الإسكان في كتالونيا، الهاتف **012** وhabitatge.gencat.cat"], ["file", "__ما هو مكتبك؟__ registresolicitants.cat، قسم «Cita prèvia»"]],
    peu: (d) => `أداة مدنية غير رسمية. المعلومات الرسمية على registresolicitants.cat. تمت المراجعة في ${d}. أُعدّت بالذكاء الاصطناعي (Claude من Anthropic) لصالح PACAgraf. ترجمة آلية للنص الأصلي بالكتالانية. CC BY-SA 4.0.`,
  },
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Marca les xifres i els noms de domini perquè l'àrab no les desordeni.
const txt = (s) => esc(s)
  .replace(/\*\*(.+?)\*\*/g, "<mark>$1</mark>")
  .replace(/__(.+?)__/g, "<b>$1</b>")
  .replace(/(www\.[a-z0-9./-]+|registresolicitants\.cat|habitatge\.gencat\.cat)/g, '<span dir="ltr">$1</span>');

function html(lang) {
  const L = T[lang];
  const data = new Date(REVISAT + "T12:00:00").toLocaleDateString(L.locale, { day: "numeric", month: "long", year: "numeric" });
  return `<!DOCTYPE html><html lang="${lang}" dir="${L.dir}"><head><meta charset="utf-8"><style>${FONTS}
@page { size: A4; margin: 0; }
:root { --persiana: #1d5a41; --ocre: #f2c230; --tinta: #1f2320; --gris: #4d554f; --ratlla: #c9cec3; --paret: #e9ece4; }
* { box-sizing: border-box; }
html, body { margin: 0; }
body { width: 210mm; height: 297mm; padding: 12mm 13mm 9mm; display: flex; flex-direction: column;
  font: 11.6pt/1.4 ${lang === "ar" ? "GA, G" : "G"}, sans-serif; color: var(--tinta); }
.ic { width: 1em; height: 1em; flex: none; }
mark { background: linear-gradient(transparent 55%, rgb(242 194 48 / .75) 55%, rgb(242 194 48 / .75) 94%, transparent 94%); color: inherit; font-weight: 700; padding: 0 .06em; }
header { display: flex; align-items: center; gap: 5mm; padding-bottom: 4mm; border-bottom: 3px solid var(--persiana); }
header > svg { width: 20mm; height: 20mm; flex: none; border-radius: 4mm; }
h1 { margin: 0; font-size: 28pt; line-height: 1.02; color: var(--persiana); letter-spacing: -.01em; }
.sub { margin: 1.5mm 0 0; font-size: 15pt; font-weight: 700; }

/* el camí: 4 passos units per una línia */
.cami { list-style: none; margin: 5mm 0 0; padding: 0; }
.pas { position: relative; display: grid; grid-template-columns: 15mm 1fr; column-gap: 5mm; padding-bottom: 3.6mm; }
.pas:not(:last-child)::before { content: ""; position: absolute; inset-inline-start: 7mm; top: 15mm; bottom: 0; width: 1.2mm; background: var(--persiana); }
.num { width: 15mm; height: 15mm; border-radius: 50%; background: var(--persiana); color: #fff; display: grid; place-items: center; font-size: 22pt; font-weight: 700; }
.pas h2 { margin: 0; display: flex; align-items: center; gap: 2.5mm; font-size: 17pt; line-height: 1.15; min-height: 15mm; }
.pas h2 .ic { width: 9mm; height: 9mm; color: var(--persiana); }
.pas ul { margin: -2mm 0 0; padding: 0; list-style: none; }
.pas li { position: relative; padding-inline-start: 5mm; margin: .6mm 0; }
.pas li::before { content: ""; position: absolute; inset-inline-start: 0; top: .62em; width: 2mm; height: 2mm; border-radius: 50%; background: var(--persiana); }

/* blocs de sota */
.baix { margin-top: auto; display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; }
.bloc h3 { margin: 0 0 2mm; font-size: 13.5pt; padding-bottom: 1.5mm; border-bottom: 2px solid var(--tinta); }
.bloc ul { margin: 0; padding: 0; list-style: none; }
.bloc li { display: flex; gap: 2.5mm; align-items: flex-start; margin: 1.6mm 0; font-size: 10.8pt; line-height: 1.35; }
.bloc li .ic { width: 6mm; height: 6mm; color: var(--persiana); margin-top: .3mm; }
.docs li .ic { color: var(--persiana); }
.imp li .ic { color: #b3261e; }
.on { margin-top: 4mm; border: 2px dashed var(--tinta); border-radius: 3mm; padding: 3.5mm 5mm; }
.on h3 { margin: 0 0 1.5mm; font-size: 13.5pt; }
.on ul { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: 1fr 1fr 1.25fr; gap: 4mm; }
.on li { display: flex; gap: 2.5mm; align-items: flex-start; font-size: 10.2pt; line-height: 1.3; }
.on li .ic { width: 6.5mm; height: 6.5mm; color: var(--persiana); }
.on li b { color: var(--persiana); }
footer { margin-top: 4mm; font-size: 7.8pt; color: var(--gris); line-height: 1.35; }
</style></head><body>
<header>${LOGO}<div><h1>${esc(L.titol)}</h1><p class="sub">${esc(L.sub)}</p></div></header>
<ol class="cami">${L.passos.map(([ic, t, items], i) => `<li class="pas"><div class="num">${i + 1}</div><div>
  <h2>${icona(ic)}${esc(t)}</h2><ul>${items.map((x) => `<li>${txt(x)}</li>`).join("")}</ul></div></li>`).join("")}</ol>
<div class="baix">
  <section class="bloc docs"><h3>${esc(L.docsT)}</h3><ul>${L.docs.map((x) => `<li>${icona("file")}<span>${txt(x)}</span></li>`).join("")}</ul></section>
  <section class="bloc imp"><h3>${esc(L.impT)}</h3><ul>${L.imp.map(([ic, x]) => `<li>${icona(ic)}<span>${txt(x)}</span></li>`).join("")}</ul></section>
</div>
<section class="on"><h3>${esc(L.onT)}</h3><ul>${L.on.map(([ic, x]) => `<li>${icona(ic)}<span>${txt(x)}</span></li>`).join("")}</ul></section>
<footer>${txt(L.peu(data))}</footer>
</body></html>`;
}

const browser = await chromium.launch();
const page = await browser.newPage();
for (const lang of Object.keys(T)) {
  await page.setContent(html(lang), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const desborda = await page.evaluate(() => document.body.scrollHeight > document.body.clientHeight + 1);
  if (desborda) console.warn(`ATENCIÓ: la infografia en ${lang} no cap en una pàgina`);
  await page.pdf({ path: join(OUT, `infografia-${lang}.pdf`), width: "210mm", height: "297mm", printBackground: true, pageRanges: "1" });
  await page.screenshot({ path: join(AQUI, `infografia-${lang}.png`), fullPage: true });
  console.log("infografia-" + lang + ".pdf");
}
await browser.close();
