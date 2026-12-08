"""Informació complementària de habitatge.gencat.cat.

Dues fonts:
- Actualitat: notes de premsa i notícies d'habitatge (10 últimes).
- Pàgines de referència: textos que canvien poc però que importen molt a
  les persones sol·licitants (límits d'ingressos, preus màxims, ajuts...).
  En guardem una empremta (hash) del contingut principal i avisem quan canvia.
"""

from __future__ import annotations

import hashlib
import re

from .parse import iso_date, text

GENCAT = "https://habitatge.gencat.cat"
ACTUALITAT = GENCAT + "/ca/Actualitat/"
REGISTRE = "https://www.registresolicitants.cat/registre"

# Pàgines que es vigilen. Clau estable -> (títol, ruta).
PAGINES_REFERENCIA = {
    "hpo": ("Habitatge amb protecció oficial", "/ca/ambits/Habitatge-proteccio-oficial/hpo/"),
    "faqs-acces": (
        "Preguntes freqüents: accés a l'habitatge protegit",
        "/ca/ambits/Habitatge-proteccio-oficial/faqs-acces-habitatge/",
    ),
    "faqs-tramits": (
        "Preguntes freqüents: tràmits i gestions d'HPO",
        "/ca/ambits/Habitatge-proteccio-oficial/faqs-tramits-igestions/",
    ),
    "ingressos-hpo": (
        "Límits d'ingressos per accedir a un habitatge protegit",
        "/ca/ambits/preus-ingressos-i-zones/taules-dingressos-de-referencia-en-materia-dhabitatge-/"
        "taules-dingressos-per-accedir-a-un-habitatge-protegit/",
    ),
    "preus-maxims": (
        "Preus màxims de venda i renda dels habitatges protegits",
        "/ca/ambits/preus-ingressos-i-zones/preus-maxims-de-venda-i-renda-dels-habitatges-protegits/",
    ),
    "zones-hpo": (
        "Zones de protecció oficial",
        "/ca/ambits/preus-ingressos-i-zones/arees_i_zones_de_referencia/zones-de-proteccio-oficial/",
    ),
    "ajuts-lloguer": (
        "Ajuts al pagament de l'habitatge",
        "/ca/ajuts/ajuts-pagament-habitatge/",
    ),
    "lloguer-joves": (
        "Subvencions al lloguer per a joves",
        "/ca/ajuts/ajuts-pagament-habitatge/subvencions-lloguer-joves/",
    ),
    "bo-lloguer-jove": (
        "Bo de lloguer jove",
        "/ca/ajuts/ajuts-pagament-habitatge/subvencions-bo-lloguer-jove/",
    ),
    # Pàgines del Registre d'on surten els textos de les guies.
    "registre-que-es": ("Registre: què és el Registre", REGISTRE + "/paginas/02_Sghp.jsp"),
    "registre-requisits": ("Registre: requisits i documentació", REGISTRE + "/paginas/pagina.jsp?idPagina=11"),
    "registre-adjudicacio": ("Registre: procediment d'adjudicació", REGISTRE + "/paginas/04_Adjudicacion.jsp"),
    "registre-formalitzacio": ("Registre: formalització de l'adjudicació", REGISTRE + "/paginas/06_FormalizacionAdjudicacion.jsp"),
    "registre-reclamacions": ("Registre: Comissió de Reclamacions", REGISTRE + "/paginas/05_ComisionReclamacion.jsp"),
    "registre-normativa": ("Registre: normativa en vigor", REGISTRE + "/apuntate/01_normativa.jsp"),
}

# Apartats de la web que depenen de cada pàgina (per saber què cal revisar si canvia).
APARTATS = {
    "hpo": ["Com funciona: règims, modalitats, qui construeix"],
    "faqs-acces": ["Com funciona: tipus d'ajuda, registres propis"],
    "faqs-tramits": ["Ja estic inscrit/a"],
    "ingressos-hpo": ["Puc optar-hi? (calculadora)", "Com funciona: règims i límits"],
    "preus-maxims": ["Com funciona: modalitats"],
    "zones-hpo": ["Puc optar-hi? (zones)"],
    "registre-que-es": ["Com funciona: què és el Registre", "Ja estic inscrit/a"],
    "registre-requisits": ["Puc optar-hi? (requisits i documents)", "Com funciona: qui s'hi pot inscriure"],
    "registre-adjudicacio": ["Com funciona: com es reparteixen els pisos", "Ja estic inscrit/a"],
    "registre-formalitzacio": ["Com funciona: com es reparteixen els pisos"],
    "registre-reclamacions": ["Ja estic inscrit/a: reclamacions"],
    "registre-normativa": ["Com funciona: normativa"],
}

_RELLEVANT = re.compile(
    r"protecci[óo] oficial|\bHPO\b|lloguer (assequible|social)|habitatge (públic|protegit|assequible)"
    r"|adjudicaci|sol·licitants|ajuts? (al|de) lloguer|bo (de )?lloguer",
    re.I,
)


def parse_actualitat(page: str) -> list[dict]:
    items = []
    for li in re.findall(r'(?is)<li class="destacat_noticies[^"]*">(.*?)</li>\s*(?=<li class="destacat|</ul>)', page):
        a = re.search(r'(?is)<a href="([^"]+)"[^>]*>\s*<span class="list-group-item-wrapper-content">(.*?)</span>', li)
        if not a:
            continue
        url, title = a.group(1), text(a.group(2))
        if url.startswith("/"):
            url = GENCAT + url
        desc = re.search(r'(?is)class="descripcio">\s*<p>(.*?)</p>', li)
        date = re.search(r'class="dataLista">([^<]+)<', li)
        resum = text(desc.group(1)) if desc else ""
        items.append(
            {
                "id": hashlib.sha1(url.encode()).hexdigest()[:12],
                "font": "habitatge.gencat.cat",
                "data": iso_date(date.group(1)) if date else None,
                "titol": title,
                "resum": resum,
                "url": url,
                "rellevant_hpo": bool(_RELLEVANT.search(title + " " + resum)),
            }
        )
    return items


def main_text(page: str) -> str:
    """Text del contingut principal (<main>), sense menús ni scripts."""
    m = re.search(r"(?is)<main\b.*?</main>", page)
    block = m.group(0) if m else page
    block = re.sub(r"(?is)<(nav|header|footer|form|script|style)\b.*?</\1>", " ", block)
    t = text(block)
    # La capçalera del Registre mostra la data del dia: no és un canvi de contingut.
    return re.sub(r"(?i)\b(dilluns|dimarts|dimecres|dijous|divendres|dissabte|diumenge),?\s+\d{1,2}\s+de\s+\w+\s+\d{4}", "", t)


def fingerprint(page: str) -> str:
    return hashlib.sha256(main_text(page).encode()).hexdigest()[:16]


# --------------------------------------------------------------------------
# Límits d'ingressos i zones (per a la calculadora "Puc optar-hi?")
# --------------------------------------------------------------------------

INGRESSOS_PATH = PAGINES_REFERENCIA["ingressos-hpo"][1]
ZONES_XLSX = GENCAT + "/web/.content/home/ambits_dactuacio/Zones_preus/Arees_i_zones_de_referencia/Taula_Municipis_Zones_i_Arees.xlsx"


def _num(s: str) -> float | None:
    s = s.strip().replace(".", "").replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return None


def parse_ingressos(page: str) -> list[dict]:
    """Taules de límits d'ingressos de la pàgina oficial.

    Retorna seccions (una per normativa de qualificació, «1. Habitatges
    qualificats a partir del ...»), cadascuna amb blocs:
    {'titol': '2,5 vegades IRSC - règim especial ...', 'vegades': 2.5,
     'indicador': 'IRSC'|'IPREM', 'columnes': ['1 membre', ...],
     'files': {'Zona A': [..], ...}}  o  {'files': {'Totes': [..]}} si no hi ha zones.
    """
    parts = re.split(r"(?is)<h2\b[^>]*>(?:(?!</h2>).)*?(\d\.\s(?:(?!</h2>).)*?)</h2>", page)
    sections = []
    for title, body in zip(parts[1::2], parts[2::2]):
        title = text(title)
        blocs: list[dict] = []
        cur = None
        for tbl in re.findall(r"(?is)<table\b.*?</table>", body):
            for tr in re.findall(r"(?is)<tr\b.*?</tr>", tbl):
                cells = [text(c) for c in re.findall(r"(?is)<t[dh]\b[^>]*>(.*?)</t[dh]>", tr)]
                if not any(cells):
                    continue
                first = cells[0]
                if first.lower().startswith("vegades"):  # taula sense zones (una fila per múltiple)
                    cur = {"sense_zones": True, "indicador": first.split()[-1], "columnes": cells[1:]}
                    continue
                if len([c for c in cells if c]) == 1 and "vegades" in first:
                    cur = {"titol": first, "columnes": [], "files": {}}
                    blocs.append(cur)
                    continue
                if not first and cur is not None:
                    cur["columnes"] = [c for c in cells[1:] if c]
                    continue
                vals = [_num(c) for c in cells[1:] if c]
                if cur is None or not vals or any(v is None for v in vals):
                    continue
                if cur.get("sense_zones"):
                    blocs.append({"titol": f"{first} vegades {cur['indicador']}", "columnes": cur["columnes"],
                                  "files": {"Totes": vals}})
                else:
                    cur["files"][first] = vals
        for b in blocs:
            vm = re.match(r"\s*([\d,]+)\s*vegades\s+(.*)", b["titol"])
            b["vegades"] = _num(vm.group(1)) if vm else None
            ind = vm.group(2) if vm else ""
            b["indicador"] = "IPREM" if "IPREM" in ind else "IRSC"
            b["titol"] = re.sub(r"Indicador de Renda de Sufici[eè]ncia de Catalunya \(IRSC\)", "IRSC", b["titol"])
            b["titol"] = re.sub(r"Indicador Públic de Renda d.Efectes Múltiples \(IPREM\)", "IPREM", b["titol"])
        blocs = [b for b in blocs if b["files"]]
        if blocs:
            sections.append({"titol": title, "blocs": blocs})
    return sections


def parse_zones_xlsx(data: bytes) -> dict:
    """Municipi -> {'zona': 'A'..'D', 'ptsh': 'ADFA 1'|..., 'ine': '08001'} del full 1."""
    import html as _html
    import io
    import zipfile

    z = zipfile.ZipFile(io.BytesIO(data))
    shared = []
    if "xl/sharedStrings.xml" in z.namelist():
        x = z.read("xl/sharedStrings.xml").decode("utf-8")
        for si in re.findall(r"(?s)<si>(.*?)</si>", x):
            shared.append(_html.unescape("".join(re.findall(r"(?s)<t[^>]*>(.*?)</t>", si))))
    sheet = z.read("xl/worksheets/sheet1.xml").decode("utf-8")
    out: dict = {}
    header: dict = {}
    for row in re.findall(r"(?s)<row[^>]*>(.*?)</row>", sheet):
        cells = {}
        for ref, attrs, inner in re.findall(r'(?s)<c r="([A-Z]+)\d+"([^>]*?)(?:/>|>(.*?)</c>)', row):
            v = re.search(r"(?s)<v>(.*?)</v>", inner or "")
            t = re.search(r"(?s)<t[^>]*>(.*?)</t>", inner or "")
            if 't="s"' in attrs and v:
                val = shared[int(v.group(1))]
            elif t:
                val = _html.unescape(t.group(1))
            else:
                val = v.group(1) if v else ""
            cells[ref] = val.strip()
        if not header and cells.get("A") == "INE":
            header = {k: v for k, v in cells.items()}
            continue
        if header and cells.get("B"):
            col = {re.sub(r"\s+", " ", h).split(" (")[0].strip(): k for k, h in header.items()}
            zona_col = next((k for h, k in col.items() if h.lower().startswith("zones geogr")), "E")
            ptsh_col = next((k for h, k in col.items() if "PTSH" in h), "C")
            out[cells["B"]] = {"ine": cells.get("A", ""), "zona": cells.get(zona_col, ""), "ptsh": cells.get(ptsh_col, "")}
    return out


def _clau_municipi(nom: str) -> str:
    import unicodedata
    m = re.search(r"\(([^)]+)\)", nom)  # "Ager (Àger)"
    if m:
        nom = m.group(1)
    nom = re.sub(r",\s*(el|la|els|les|es|l')\s*$", "", nom, flags=re.I)
    nom = unicodedata.normalize("NFKD", nom.replace("’", "'")).encode("ascii", "ignore").decode().lower()
    nom = re.sub(r"^(el|la|els|les|es)\s+|^l'", "", nom.strip())
    return re.sub(r"[^a-z0-9]", "", nom)


# Noms del Registre que no coincideixen amb la taula oficial (canvis de nom o grafies antigues).
ALIES_MUNICIPIS = {
    "Boadella d'Empordà": "Boadella i les Escaules",
    "Cabrera d'Igualada": "Cabrera d'Anoia",
    "Calonge": "Calonge i Sant Antoni",
    "Castell-Platja d'Aro": "Castell d'Aro, Platja d'Aro i s'Agaró",
    "Hostalets de Balenyà": "Balenyà",
    "La Bisbal de Falset": "Bisbal de Montsant, la",
    "Monells Cruilles": "Cruïlles, Monells i Sant Sadurní de l'Heura",
    "Roda de Barà": "Roda de Berà",
    "Sant Carles de La Ràpita": "Ràpita, la",
}


def zones_per_municipis(zones: dict, noms: list[str]) -> dict:
    """Associa els noms del Registre ('El Masnou', 'Bigues I Riells') als de la taula oficial."""
    per_clau = {_clau_municipi(k): k for k in zones}
    out = {}
    for nom in noms:
        c = _clau_municipi(nom)
        key = ALIES_MUNICIPIS.get(nom) if ALIES_MUNICIPIS.get(nom) in zones else per_clau.get(c)
        if key is None:
            cands = [k for kc, k in per_clau.items() if kc.startswith(c) or c.startswith(kc)]
            key = cands[0] if len(cands) == 1 else None
        if key:
            out[nom] = dict(zones[key], nom_oficial=key)
    return out
