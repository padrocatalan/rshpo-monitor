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
    block = re.sub(r"(?is)<(nav|header|footer|form)\b.*?</\1>", " ", block)
    return text(block)


def fingerprint(page: str) -> str:
    return hashlib.sha256(main_text(page).encode()).hexdigest()[:16]
