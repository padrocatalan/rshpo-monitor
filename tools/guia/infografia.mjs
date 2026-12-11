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
    docsT: "Què has de portar per inscriure't",
    docsSub: "Tothom ha de portar:",
    docs: ["La **sol·licitud d'inscripció** emplenada i **signada per totes les persones majors d'edat** que viureu juntes.", "**Fotocòpia del DNI o NIE** de cada persona.", "**Fotocòpia del llibre de família**, o un document que demostri que viviu junts o que sou parella estable.", "**Certificat d'empadronament** amb la data d'alta. El demanes a l'ajuntament.", "**Justificants d'ingressos** de totes les persones: la declaració de la renda o certificats d'ingressos."],
    siT: "I, a més, només si et passa això:",
    si: [["No fas la declaració de la renda", "declaració responsable, justificants d'ingressos i retencions, i certificat d'Hisenda que no l'has presentada."], ["Separat/da o divorciat/da", "conveni regulador i sentència."], ["Família nombrosa o monoparental", "el títol."], ["Discapacitat del 33% o més", "el certificat de discapacitat. Marca-ho a la sol·licitud."], ["Víctima de violència masclista", "explica-ho a l'oficina: algunes promocions reserven pisos."], ["Risc de desnonament (Llei 24/2015)", "el document específic de la web del Registre."]],
    docsNota: "Segons el teu cas, a l'oficina et poden demanar altres papers. Font: registresolicitants.cat, «Requisits / Documentació».",
    impT: "Molt important",
    imp: [["alert", "Si renuncies a un pis sense motiu, estaràs **5 anys** sense poder-te inscriure."], ["user", "Ningú et demanarà contrasenyes ni diners per telèfon o missatge."], ["home", "Si pots perdre el pis on vius, ves de seguida als serveis socials de l'ajuntament."]],
    onT: "On t'ajuden",
    on: [["pin", "__Per inscriure't:__ l'oficina local d'habitatge o l'Oficina Comarcal d'Habitatge del teu consell comarcal"], ["phone", "__Informació:__ Agència de l'Habitatge, telèfon **012**"], ["globe", "__Webs oficials:__ registresolicitants.cat i habitatge.gencat.cat"], ["file", "__Quina oficina et toca?__ registresolicitants.cat › «Cita prèvia»"]],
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
    docsT: "Qué tienes que llevar para inscribirte",
    docsSub: "Todo el mundo tiene que llevar:",
    docs: ["La **solicitud de inscripción** rellenada y **firmada por todas las personas mayores de edad** que viviréis juntas.", "**Fotocopia del DNI o NIE** de cada persona.", "**Fotocopia del libro de familia**, o un documento que demuestre que vivís juntos o que sois pareja estable.", "**Certificado de empadronamiento** con la fecha de alta. Lo pides en el ayuntamiento.", "**Justificantes de ingresos** de todas las personas: la declaración de la renta o certificados de ingresos."],
    siT: "Y, además, solo si te pasa esto:",
    si: [["No haces la declaración de la renta", "declaración responsable, justificantes de ingresos y retenciones, y certificado de Hacienda de que no la has presentado."], ["Separado/a o divorciado/a", "convenio regulador y sentencia."], ["Familia numerosa o monoparental", "el título."], ["Discapacidad del 33% o más", "el certificado de discapacidad. Márcalo en la solicitud."], ["Víctima de violencia machista", "explícalo en la oficina: algunas promociones reservan pisos."], ["Riesgo de desahucio (Ley 24/2015)", "el documento específico de la web del Registro."]],
    docsNota: "Según tu caso, en la oficina te pueden pedir otros papeles. Fuente: registresolicitants.cat, «Requisits / Documentació».",
    impT: "Muy importante",
    imp: [["alert", "Si renuncias a un piso sin motivo, estarás **5 años** sin poder inscribirte."], ["user", "Nadie te pedirá contraseñas ni dinero por teléfono o mensaje."], ["home", "Si puedes perder el piso donde vives, ve enseguida a los servicios sociales del ayuntamiento."]],
    onT: "Dónde te ayudan",
    on: [["pin", "__Para inscribirte:__ la oficina local de vivienda o la Oficina Comarcal de Vivienda de tu consejo comarcal"], ["phone", "__Información:__ Agència de l'Habitatge, teléfono **012**"], ["globe", "__Webs oficiales:__ registresolicitants.cat y habitatge.gencat.cat"], ["file", "__¿Qué oficina te toca?__ registresolicitants.cat › «Cita prèvia»"]],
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
    docsT: "What to bring to register",
    docsSub: "Everyone must bring:",
    docs: ["The **registration application**, filled in and **signed by every adult** who will live together.", "**A photocopy of the DNI or NIE** (ID) of each person.", "**A photocopy of the family book** (llibre de família), or a document proving that you live together or are a stable couple.", "**Certificate of residence** (certificat d'empadronament) showing the date you registered. Ask for it at the town council.", "**Proof of income** for everyone: the tax return (declaració de la renda) or income certificates."],
    siT: "And also, only if this applies to you:",
    si: [["You don't file a tax return", "a signed statement (declaració responsable), proof of income and tax withheld, and a Tax Agency certificate of non-filing."], ["Separated or divorced", "separation agreement (conveni regulador) and court ruling."], ["Large or single-parent family", "the official family certificate (títol)."], ["Disability of 33% or more", "the disability certificate. Tick it on the application."], ["Victim of gender-based violence", "tell the office: some developments reserve homes."], ["Risk of eviction (Law 24/2015)", "the specific form on the Register's website."]],
    docsNota: "The office may ask for other papers depending on your case.",
    impT: "Very important",
    imp: [["alert", "If you turn a home down without good reason, you can't register again for **5 years**."], ["user", "Nobody will ask you for passwords or money by phone or message."], ["home", "If you may lose your home, go straight away to the town council's social services."]],
    onT: "Where to get help",
    on: [["pin", "__To register:__ your local housing office or the County Housing Office (consell comarcal)"], ["phone", "__Information:__ Catalan Housing Agency, phone **012**"], ["globe", "__Official websites:__ registresolicitants.cat and habitatge.gencat.cat"], ["file", "__Which office is yours?__ registresolicitants.cat › \"Cita prèvia\""]],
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
    docsT: "ما الذي يجب أن تحضره للتسجيل",
    docsSub: "على الجميع إحضار:",
    docs: ["**طلب التسجيل** مملوءًا و**موقّعًا من جميع البالغين** الذين سيعيشون معًا.", "**نسخة من DNI أو NIE** (الهوية) لكل شخص.", "**نسخة من دفتر العائلة** (llibre de família)، أو وثيقة تثبت أنكم تعيشون معًا أو أنكم شريكان مستقران.", "**شهادة الإقامة** (certificat d'empadronament) مع تاريخ التسجيل. تطلبها من البلدية.", "**إثباتات الدخل** لجميع الأشخاص: التصريح الضريبي (declaració de la renda) أو شهادات الدخل."],
    siT: "وبالإضافة إلى ذلك، فقط في هذه الحالات:",
    si: [["لا تقدّم تصريحًا ضريبيًا", "تصريح بالمسؤولية (declaració responsable)، وإثباتات الدخل والاقتطاعات، وشهادة من مصلحة الضرائب تفيد بأنك لم تقدّمه."], ["منفصل أو مطلّق", "اتفاقية الانفصال (conveni regulador) والحكم."], ["عائلة كبيرة أو أحادية الوالد", "الشهادة الرسمية (títol)."], ["إعاقة بنسبة 33% أو أكثر", "شهادة الإعاقة. أشِر إلى ذلك في الطلب."], ["ضحية عنف قائم على النوع الاجتماعي", "أخبر المكتب بذلك: بعض المشاريع تخصّص مساكن."], ["خطر الإخلاء (القانون 24/2015)", "الوثيقة الخاصة الموجودة على موقع السجل."]],
    docsNota: "حسب حالتك، قد يطلب منك المكتب أوراقًا أخرى. المصدر: registresolicitants.cat، «Requisits / Documentació».",
    impT: "مهم جدًا",
    imp: [["alert", "إذا رفضت مسكنًا دون سبب، لن تتمكن من التسجيل لمدة **5 سنوات**."], ["user", "لن يطلب منك أحد كلمات مرور أو مالًا عبر الهاتف أو الرسائل."], ["home", "إذا كنت معرّضًا لفقدان مسكنك، توجّه فورًا إلى الخدمات الاجتماعية في البلدية."]],
    onT: "أين تجد المساعدة",
    on: [["pin", "__للتسجيل:__ مكتب السكن المحلي أو مكتب السكن التابع للمجلس المحلي للمنطقة (consell comarcal)"], ["phone", "__للمعلومات:__ وكالة الإسكان في كتالونيا، الهاتف **012**"], ["globe", "__المواقع الرسمية:__ registresolicitants.cat و habitatge.gencat.cat"], ["file", "__ما هو مكتبك؟__ registresolicitants.cat › «Cita prèvia»"]],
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
body { width: 210mm; height: 297mm; padding: 10mm 13mm 8mm; display: flex; flex-direction: column;
  font: 11pt/1.38 ${lang === "ar" ? "GA, G" : "G"}, sans-serif; color: var(--tinta); }
.ic { width: 1em; height: 1em; flex: none; }
mark { background: linear-gradient(#f6d56b, #f6d56b) no-repeat 0 88% / 100% 42%; color: inherit; font-weight: 700; padding: 0 .06em; }
header { display: flex; align-items: center; gap: 5mm; padding-bottom: 4mm; border-bottom: 3px solid var(--persiana); }
header > svg { width: 20mm; height: 20mm; flex: none; border-radius: 4mm; }
h1 { margin: 0; font-size: 26pt; line-height: 1.02; color: var(--persiana); letter-spacing: -.01em; }
.sub { margin: 1.5mm 0 0; font-size: 15pt; font-weight: 700; }

/* els 4 passos, en dues columnes i per ordre */
.cami { list-style: none; margin: 3.5mm 0 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 3.5mm 7mm; }
.pas { display: grid; grid-template-columns: 11mm 1fr; column-gap: 3mm; align-items: start; }
.num { width: 11mm; height: 11mm; border-radius: 50%; background: var(--persiana); color: #fff; display: grid; place-items: center; font-size: 17pt; font-weight: 700; }
.pas h2 { margin: 0; display: flex; align-items: center; gap: 2mm; font-size: 14pt; line-height: 1.15; min-height: 11mm; }
.pas h2 .ic { width: 7mm; height: 7mm; color: var(--persiana); }
.pas ul { margin: .5mm 0 0; padding: 0; list-style: none; grid-column: 1 / -1; }
.pas li { position: relative; padding-inline-start: 4.5mm; margin: .5mm 0; font-size: 10.4pt; line-height: 1.33; }
.pas li::before { content: ""; position: absolute; inset-inline-start: .5mm; top: .58em; width: 1.8mm; height: 1.8mm; border-radius: 50%; background: var(--persiana); }

/* documentació: el bloc principal */
.docs { margin-top: 3mm; border: 2.5px solid var(--persiana); border-radius: 3mm; padding: 4mm 5mm 3.5mm; }
.docs h3 { margin: 0 0 2mm; display: flex; align-items: center; gap: 2.5mm; font-size: 16pt; color: var(--persiana); }
.docs h3 .ic { width: 8mm; height: 8mm; }
.docs-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; }
.docs-sub { margin: 0 0 1.5mm; font-weight: 700; font-size: 11pt; }
.caixes, .si { margin: 0; padding: 0; list-style: none; }
.caixes li { display: flex; gap: 2.5mm; align-items: flex-start; margin: 1.1mm 0; font-size: 10.4pt; line-height: 1.33; }
.caixa { flex: none; width: 4.6mm; height: 4.6mm; border: 1.6px solid var(--tinta); border-radius: 1mm; margin-top: .4mm; background: #fff; }
.caixes b, .caixes mark { font-weight: 700; }
.caixes mark { background: none; }
.si li { margin: 1mm 0; font-size: 10pt; line-height: 1.33; padding-inline-start: 3mm; border-inline-start: 0; position: relative; }
.si li::before { content: ""; position: absolute; inset-inline-start: 0; top: .5em; width: 1.4mm; height: 1.4mm; background: var(--tinta); }
.docs-nota { margin: 2mm 0 0; font-size: 9pt; color: var(--gris); line-height: 1.3; }

/* avisos i ajuda, al costat */
.baix { margin-top: 3mm; display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; align-items: start; }
.bloc h3, .on h3 { margin: 0 0 2mm; font-size: 12.5pt; padding-bottom: 1.2mm; border-bottom: 2px solid var(--tinta); }
.bloc ul, .on ul { margin: 0; padding: 0; list-style: none; }
.bloc li, .on li { display: flex; gap: 2.2mm; align-items: flex-start; margin: 1.3mm 0; font-size: 9.9pt; line-height: 1.32; }
.bloc li .ic, .on li .ic { width: 5.5mm; height: 5.5mm; color: var(--persiana); margin-top: .2mm; }
.imp li .ic { color: #b3261e; }
.imp { border: 2.5px solid #b3261e; border-radius: 3mm; padding: 3mm 4mm 1.5mm; }
.imp h3 { border-bottom: 0; padding-bottom: 0; color: #b3261e; }
.on { border: 2px dashed var(--tinta); border-radius: 3mm; padding: 3mm 4mm 1.5mm; }
.on h3 { border-bottom: 0; padding-bottom: 0; }
.on li b { color: var(--persiana); }
footer { margin-top: auto; padding-top: 3mm; font-size: 7.8pt; color: var(--gris); line-height: 1.35; }
</style></head><body>
<header>${LOGO}<div><h1>${esc(L.titol)}</h1><p class="sub">${esc(L.sub)}</p></div></header>
<ol class="cami">${L.passos.map(([ic, t, items], i) => `<li class="pas"><div class="num">${i + 1}</div><div>
  <h2>${icona(ic)}${esc(t)}</h2><ul>${items.map((x) => `<li>${txt(x)}</li>`).join("")}</ul></div></li>`).join("")}</ol>
<section class="docs">
  <h3>${icona("file")}${esc(L.docsT)}</h3>
  <div class="docs-cols">
    <div><p class="docs-sub">${esc(L.docsSub)}</p><ul class="caixes">${L.docs.map((x) => `<li><span class="caixa"></span><span>${txt(x)}</span></li>`).join("")}</ul></div>
    <div><p class="docs-sub">${esc(L.siT)}</p><ul class="si">${L.si.map(([c, x]) => `<li><b>${txt(c)}:</b> ${txt(x)}</li>`).join("")}</ul>
      <p class="docs-nota">${txt(L.docsNota)}</p></div>
  </div>
</section>
<div class="baix">
  <section class="bloc imp"><h3>${esc(L.impT)}</h3><ul>${L.imp.map(([ic, x]) => `<li>${icona(ic)}<span>${txt(x)}</span></li>`).join("")}</ul></section>
  <section class="on"><h3>${esc(L.onT)}</h3><ul>${L.on.map(([ic, x]) => `<li>${icona(ic)}<span>${txt(x)}</span></li>`).join("")}</ul></section>
</div>
<footer>${txt(L.peu(data))}</footer>
</body></html>`;
}

const browser = await chromium.launch();
const page = await browser.newPage();
for (const lang of Object.keys(T)) {
  await page.setContent(html(lang), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const desborda = await page.evaluate(() => document.body.scrollHeight > document.body.clientHeight + 1);
  if (desborda) console.warn(`ATENCIÓ: la infografia en ${lang} no cap en una pàgina (${await page.evaluate(() => document.body.scrollHeight - document.body.clientHeight)} px de més)`);
  await page.pdf({ path: join(OUT, `infografia-${lang}.pdf`), width: "210mm", height: "297mm", printBackground: true, pageRanges: "1" });
  await page.screenshot({ path: join(AQUI, `infografia-${lang}.png`), fullPage: true });
  console.log("infografia-" + lang + ".pdf");
}
await browser.close();
