# Pisos de Protecció Oficial

Eina ciutadana **no oficial** per seguir la informació pública del
[Registre de Sol·licitants d'Habitatge amb Protecció Oficial de Catalunya](https://www.registresolicitants.cat/registre/)
(RSHPO) i de [habitatge.gencat.cat](https://habitatge.gencat.cat/ca/inici/), i rebre avisos quan hi ha novetats.

> No té cap relació amb la Generalitat ni amb l'Agència de l'Habitatge de Catalunya.
> La informació vàlida és sempre la de les webs oficials.

## Què fa

| Font | Què se'n llegeix | Avís quan… |
|---|---|---|
| RSHPO · Notificacions i anuncis | Data, títol, cos i PDF de cada anunci. S'hi afegeixen el tipus (alerta, inici, anul·lació…), el municipi, el règim i el nombre d'habitatges. | …es publica un anunci nou |
| RSHPO · Procediments d'adjudicació | Expedients actius i tancats de cada municipi: dates (límit d'inscripció, llistes, al·legacions, sorteig) i documents | …s'obre un procediment, s'hi afegeix un document o es tanca |
| habitatge.gencat.cat · Actualitat | Notes de premsa sobre habitatge protegit o assequible | …n'hi ha una de nova i és rellevant |
| habitatge.gencat.cat · pàgines de referència | Límits d'ingressos, preus màxims, zones, ajuts al lloguer, preguntes freqüents sobre l'HPO | …canvia el contingut de la pàgina |

A més, la web inclou:

- **Guia «Vull un pis social o protegit»**: tipus d'ajuda, què és el Registre, requisits, règims i
  límits d'ingressos, modalitats (compra, lloguer, lloguer amb opció de compra, dret de superfície),
  qui construeix, com s'adjudica i municipis amb registre propi. Cada apartat cita la font oficial.
- **Guia «Ja estic inscrit/a, i ara què?»**: caducitat i renovació, canvis de municipis o de
  modalitats (instància a l'oficina), llistes, al·legacions, sorteig, renúncies i reclamacions.
- **Puc optar-hi?**: calculadora amb tres preguntes (persones, ingressos anuals i municipi) que
  compara amb els límits oficials de cada règim, segons la normativa amb què es va qualificar el pis
  (`web/data/ingressos.json`, extret de la pàgina de taules d'ingressos i de la taula oficial de
  municipis, zones i àrees). Inclou la llista de requisits i la de documents per marcar.
- **Perfil** (només al dispositiu): municipi d'empadronament, inscripció i data (en calcula la
  caducitat), municipis sol·licitats, modalitats i procediments que se segueixen.
- **Quina oficina et correspon**: directori extret de la cita prèvia del Registre per a cada
  municipi (`web/data/oficines_oficial.json`), més les correccions de
  `scraper/oficines_locals.json` per a casos que la web oficial no recull (indicant-ne la font i si
  estan confirmades).
- **Seguiment de procediments**: fase actual (llistes, termini d'al·legacions, sorteig…), què cal
  fer en cada moment i avisos quan hi apareixen documents nous.

**Privacitat.** No es descarreguen ni es reprodueixen els llistats de persones admeses ni els
resultats dels sorteigs (`listadoCupos.jsp`), perquè contenen dades personals: només s'hi enllaça.
L'app no demana mai credencials. Els municipis preferits es desen al dispositiu (`localStorage`).

## Difusió i instal·lació

- La web és una PWA: es pot instal·lar al mòbil (Android i iPhone) des del navegador, sense botigues.
  La pestanya «Instal·la l'app» (`#installa`) explica com fer-ho a cada sistema.
- **Selector d'idioma** (català, castellà, anglès, àrab) a la capçalera. La web és en català; les altres
  llengües les tradueix al moment el giny de Google Translate, que només es carrega si algú en tria una
  (llavors el text de la pàgina s'envia a Google). Té errors: cal marcar amb `translate="no"` els noms
  propis que tradueix malament, com «Generalitat».
- **Infografia d'una pàgina A4** (`web/guia/infografia-*.pdf`) en les mateixes 4 llengües: els 4 passos,
  els papers, el que és molt important i on t'ajuden. Textos i disseny a `tools/guia/infografia.mjs`;
  per regenerar-la: `cd tools/guia && npm install && node infografia.mjs`.
- **Guia en PDF** en català, castellà, anglès i àrab (`web/guia/guia-*.pdf`), amb botó de descàrrega a
  «Com funciona» i «Ja estic inscrit/a». Els textos són a `tools/guia/textos.mjs`; les traduccions són
  automàtiques (fetes amb IA) i convé que les revisi una persona nativa. Per regenerar-los (cal Playwright):
  `cd tools/guia && npm install && node build.mjs`. Ho has de fer cada cop que canviïs la guia o
  `GUIA_REVISADA`, perquè el PDF porta la data de revisió.
- `web/cartell.html` és un cartell A4 per imprimir amb codi QR. Si canvia l'adreça pública, regenera
  el QR amb `pip install qrcode && python tools/qr.py https://la-nova-adreça/`.

## Estructura

```
scraper/            Rastrejador en Python 3.11+ (només biblioteca estàndard)
  rshpo/fetch.py      descàrrega amb pausa entre peticions; TLS antic només per al domini del Registre
  rshpo/parse.py      parsers de les pàgines del Registre
  rshpo/gencat.py     notícies i pàgines de referència de habitatge.gencat.cat
  rshpo/classify.py   tipus, municipi, règim i nombre d'habitatges de cada anunci
  rshpo/main.py       orquestració: compara amb l'estat anterior, desa JSON, genera canals, avisa
  rshpo/feeds.py      canals Atom
  rshpo/telegram.py   avisos a un canal de Telegram
  tests/              tests amb pàgines reals desades com a fixtures
web/                Web estàtica i PWA instal·lable (HTML, CSS i JS sense dependències)
  data/*.json         dades generades pel rastrejador
  feeds/*.xml         canals Atom: tots, generalitat i un per municipi
.github/workflows/monitor.yml   execució cada 3 hores, commit de les dades i desplegament opcional
```

## Fer-lo servir en local

```bash
cd scraper
python -m pytest -q                       # tests
python -m rshpo.main --data ../web/data --feeds ../web/feeds --no-notify
cd ../web && python -m http.server 8000   # http://localhost:8000
```

La primera execució llegeix 40 pàgines d'anuncis (uns 200 anuncis) i triga uns 10 minuts per la
pausa d'1,5 s entre peticions. Les següents només llegeixen el que és nou (≈ 30 peticions).
La primera execució no genera avisos, perquè tot seria «nou».

El directori d'oficines es descarrega a part (≈950 peticions; el workflow ho fa el dia 2 de cada mes):
`python -m rshpo.main --data ../web/data --oficines`. La mateixa ordre actualitza els límits
d'ingressos i les zones; l'execució normal també ho fa quan detecta que han canviat les pàgines oficials.

Variables d'entorn: `RSHPO_MAX_PAGES` (pàgines d'anuncis, 40 per defecte), `RSHPO_DELAY` (segons
entre peticions), `RSHPO_SITE_URL` (URL pública de la web, per als canals), `TELEGRAM_BOT_TOKEN`
i `TELEGRAM_CHAT_ID`.

## Posada en marxa

1. **Telegram**: crea un bot amb @BotFather, crea un canal públic i afegeix-hi el bot com a
   administrador. Desa `TELEGRAM_BOT_TOKEN` i `TELEGRAM_CHAT_ID` (p. ex. `@nom_del_canal`) a
   *Settings → Secrets and variables → Actions → Secrets*. Posa l'enllaç del canal a `web/config.js`.
2. **Publicar la web**. GitHub Pages no està disponible en repositoris privats amb el pla gratuït.
   Opcions:
   - Fer el repositori públic (*Settings → General → Danger Zone → Change visibility*) i triar
     *Settings → Pages → Source: GitHub Actions*. Quan el repositori és públic, el workflow publica
     la web sol a `https://<usuari>.github.io/rshpo-monitor/` (per desactivar-ho: variable
     `DEPLOY_PAGES=false`).
   - O connectar el repositori a Cloudflare Pages o Netlify amb el directori de publicació `web`
     i sense ordre de compilació. Cada commit de dades hi farà un desplegament nou.
3. Si fas servir un domini propi, defineix la variable `RSHPO_SITE_URL` amb l'URL final perquè els
   canals hi enllacin (per defecte, l'adreça de GitHub Pages).

## Limitacions conegudes i properes passes

- **Push amb l'app tancada**: cal un petit servei que desi les subscripcions i enviï les
  notificacions (p. ex. un Cloudflare Worker amb KV i claus VAPID), que el workflow cridaria amb
  els esdeveniments nous. Ara mateix l'app avisa de les novetats dels teus municipis quan l'obres.
- **Filtrat per municipi a Telegram**: el canal envia totes les novetats amb etiquetes. Per
  rebre-les filtrades cal un bot amb estat (un altre petit servei).
- **Barcelona** no surt al desplegable de municipis del Registre, tot i que els anuncis en parlen;
  s'hi afegeix a mà en reconèixer municipis.
- Les webs oficials poden canviar l'HTML sense avís: els tests amb fixtures reals ajuden a
  detectar-ho, però el workflow fallarà si l'estructura canvia molt.
- El servidor del Registre només accepta xifrats TLS 1.2 antics: el rastrejador els activa
  només per a aquest domini, sense desactivar la verificació del certificat.

## Crèdits

Elaborat amb intel·ligència artificial: **Claude**, d'Anthropic, n'ha fet el disseny, el codi
(rastrejador, web, servei d'avisos) i els textos de les guies, per encàrrec i sota la direcció de
**PACAgraf**. Els textos s'han redactat a partir de les fonts oficials citades a cada apartat i les
traduccions de la guia en PDF també són automàtiques: si hi trobes un error, obre una *issue*.

## Llicència

- **Tipografia**: [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/), del Braille
  Institute, pensada per a persones amb baixa visió (llicència SIL OFL, a `web/fonts/OFL.txt`).

- **Codi** (rastrejador, web i workflow): [GNU AGPL v3](LICENSE). Pots reutilitzar-lo i modificar-lo;
  si en publiques una versió modificada, també en un servidor, n'has de compartir el codi amb la
  mateixa llicència.
- **Textos de les guies** i disseny: [CC BY-SA 4.0](LICENSE-CONTINGUTS). Cita «Pisos de Protecció Oficial» i
  comparteix les obres derivades amb la mateixa llicència.
- **Dades** de `web/data/`: provenen de webs públiques de la Generalitat (registresolicitants.cat i
  habitatge.gencat.cat). En reutilitzar-les, cal citar-ne la font original.

Les contribucions (correccions de les guies, oficines que falten, millores) són benvingudes amb
*issues* o *pull requests*.
