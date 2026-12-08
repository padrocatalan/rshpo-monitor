"""Analitzadors (parsers) de les pàgines del Registre de Sol·licitants d'HPO.

L'HTML de la web oficial és antic i poc regular (etiquetes sense tancar,
<li> dins de <li>, etc.), així que en lloc d'un arbre DOM fem servir
expressions regulars sobre fragments ben delimitats. Cada funció rep el
text HTML ja descodificat i retorna estructures de dades simples.
"""

from __future__ import annotations

import html
import re

from .fetch import absolute

_TAG = re.compile(r"<[^>]+>")
_WS = re.compile(r"\s+")


def text(fragment: str) -> str:
    """Text visible d'un fragment HTML, amb els espais normalitzats."""
    fragment = re.sub(r"(?is)<(script|style).*?</\1>", " ", fragment)
    return _WS.sub(" ", html.unescape(_TAG.sub(" ", fragment))).strip()


def iso_date(value: str | None) -> str | None:
    """'04/12/2026' -> '2026-12-04'. Retorna None si no és una data."""
    if not value:
        return None
    m = re.search(r"(\d{1,2})/(\d{1,2})/(\d{4})", value)
    if not m:
        return None
    d, mth, y = m.groups()
    return f"{y}-{int(mth):02d}-{int(d):02d}"


# --------------------------------------------------------------------------
# Notificacions i anuncis
# --------------------------------------------------------------------------

_NEWS_ITEM = re.compile(
    r'(?is)class="notizd">\s*(\d{2}/\d{2}/\d{4}).*?'
    r'href="03_noticias_detalle\.jsp\?idNoticia=(\d+)"[^>]*>(.*?)</a>'
)


def parse_news_list(page: str) -> list[dict]:
    """Llista d'anuncis d'una pàgina de 03_noticias.jsp."""
    return [
        {"id": int(nid), "data": iso_date(date), "titol": text(title)}
        for date, nid, title in _NEWS_ITEM.findall(page)
    ]


def news_last_page(page: str) -> int:
    nums = [int(n) for n in re.findall(r"numpagactual=(\d+)", page)]
    return max(nums, default=1)


def parse_news_detail(page: str) -> dict:
    """Data, títol, cos i documents d'un anunci (03_noticias_detalle.jsp)."""
    start = page.find("Detall de la Notific")
    end = page.find("barraEnlaceHome", start)
    if end > 0:
        end = page.rfind("<", start, end)
    block = page[start:end] if start >= 0 and end > start else page
    m = re.search(r"(?is)<strong>(.*?)</strong>(.*)", block)
    title = text(m.group(1)) if m else ""
    rest = m.group(2) if m else block
    docs = []
    for href, label in re.findall(r'(?is)<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', rest):
        if href.startswith("javascript:"):
            continue
        name = text(label)
        if not name or name.lower().startswith("llegir-ne"):
            name = "Document"
        docs.append({"nom": name, "url": absolute(href)})
    body = text(rest)
    body = re.sub(r"\s*Llegir-ne més\s*", " ", body).strip()
    return {"data": iso_date(text(block[:600])), "titol": title, "cos": body, "documents": docs}


# --------------------------------------------------------------------------
# Procediments d'adjudicació (01_sorteos.jsp)
# --------------------------------------------------------------------------


def parse_municipalities(page: str) -> list[dict]:
    """Opcions del desplegable de municipis: [{'codi': 842, 'nom': 'Abrera'}, ...]."""
    m = re.search(r'(?is)<select[^>]*id="ambito".*?</select>', page)
    if not m:
        return []
    out = []
    for value, name in re.findall(r'(?is)<option value="(\d+)"[^>]*>(.*?)</option>', m.group(0)):
        name = text(name)
        if value != "0" and name:
            out.append({"codi": int(value), "nom": name})
    return out


def parse_open_index(page: str) -> list[dict]:
    """'Llistat expedients amb procediment obert': municipis amb expedients."""
    seen, out = set(), []
    for amb, name in re.findall(r'(?is)01_sorteos\.jsp\?&(?:amp;)?ambito=(\d+)"[^>]*>(.*?)</a>', page):
        if amb in seen:
            continue
        seen.add(amb)
        out.append({"ambit": int(amb), "nom": text(name)})
    return out


_FIELDS = {
    "Municipi": "municipi",
    "Límit Inscripció": "limit_inscripcio",
    "Public. Llistats Provisionals": "llistats_provisionals",
    "Fi termini al·legacions": "fi_allegacions",
    "Public. Llistats Definitius": "llistats_definitius",
    "Data Sorteig": "data_sorteig",
}
_FIELD_RE = re.compile(r"(" + "|".join(re.escape(k) for k in _FIELDS) + r")\s*:")

_COLUMNS = [
    "bases",
    "tipologia",
    "llistats_provisionals_admesos",
    "resolucio_llistats_definitius",
    "llistats_definitius_admesos",
    "convocatoria_sorteig",
    "resultat_sorteig",
]


def _links(fragment: str) -> list[dict]:
    return [{"url": absolute(h, "https://www.registresolicitants.cat/registre/apuntate/")}
            for h in re.findall(r'(?i)href="([^"]+)"', fragment)]


def _parse_procedure(block: str, estat: str) -> dict:
    head, _, table = block.partition("Resultat sorteigs")
    title_m = re.search(r'(?is)class="txtMa">(.*?)</span>', head)
    proc: dict = {"estat": estat, "titol": text(title_m.group(1)) if title_m else ""}

    # Camps "Etiqueta: valor" de la capçalera.
    head_txt = text(head.split("Documentació")[0])
    parts = _FIELD_RE.split(head_txt)
    for label, value in zip(parts[1::2], parts[2::2]):
        key = _FIELDS[label]
        value = value.strip()
        proc[key] = value if key == "municipi" else iso_date(value)

    # Documents de la llista "Documentació".
    docs = []
    if "Documentació" in head:
        doc_part = head.split("Documentació", 1)[1]
        for href, label in re.findall(
            r'(?is)<a[^>]+href="([^"]+)"[^>]*>.*?</a>\s*<span[^>]*>(.*?)</span>', doc_part
        ):
            docs.append({"nom": text(label), "url": absolute(href)})
    proc["documents"] = docs

    # Taula de 7 columnes: Bases, Tipologia, Llistats..., Resultat sorteig.
    cells = re.findall(r"(?is)<td[^>]*>(.*?)</td>", table)[: len(_COLUMNS)]
    columnes: dict = {}
    tipologia = []
    for name, cell in zip(_COLUMNS, cells):
        links = _links(cell)
        label = text(cell)
        if name == "tipologia" and label:
            tipologia.append(label)
        if links:
            # Els llistats web (listadoCupos.jsp) contenen dades personals:
            # només n'enllacem la pàgina oficial, no en descarreguem el contingut.
            for link in links:
                link["tipus"] = "llistat_web" if "listadoCupos" in link["url"] else "pdf"
            columnes[name] = links
    proc["tipologia"] = tipologia
    proc["columnes"] = columnes
    return proc


_TABLE_START = re.compile(r"(?i)<table[^>]*BORDER-TOP")


def parse_procedures(page: str) -> list[dict]:
    """Expedients actius i tancats d'una pàgina 01_sorteos.jsp?ambito=N."""
    out = []
    i_act = page.find("Expedients Actius")
    i_tan = page.find("Expedients Tancats")
    i_end = page.find("contenedoraPie")
    sections = []
    if i_act >= 0:
        sections.append(("actiu", page[i_act : i_tan if i_tan > i_act else i_end]))
    if i_tan >= 0:
        sections.append(("tancat", page[i_tan:i_end]))
    for estat, section in sections:
        starts = [m.start() for m in _TABLE_START.finditer(section)]
        for a, b in zip(starts, starts[1:] + [len(section)]):
            out.append(_parse_procedure(section[a:b], estat))
    return out
