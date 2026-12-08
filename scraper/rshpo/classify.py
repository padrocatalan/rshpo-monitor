"""Enriquiment dels anuncis: tipus, municipi, règim i nombre d'habitatges."""

from __future__ import annotations

import re
import unicodedata

TIPUS = {
    "alerta": "Alerta (propera adjudicació)",
    "inici": "Inici de procediment",
    "sorteig": "Sorteig",
    "llistes": "Llistes / resultats",
    "anul·lacio": "Anul·lació o modificació",
    "altres": "Altres",
}


def _norm(s: str) -> str:
    s = s.replace("’", "'").replace("´", "'")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"\s+", " ", s.lower()).strip()


# Municipis que surten als anuncis però no al desplegable del Registre.
EXTRA_MUNICIPIS = ["Barcelona"]
_ARTICLE = re.compile(r"^(el|la|els|les)\s+|^l'", re.I)


def _ascii(s: str) -> str:
    """Treu accents i unifica apòstrofs, però conserva majúscules."""
    s = s.replace("’", "'").replace("´", "'")
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()


def _variants(nom: str) -> list[str]:
    """'El Prat de Llobregat' també s'escriu 'del Prat de Llobregat', 'al Prat...'."""
    n = re.sub(r"\s+", " ", _ascii(nom)).strip()
    out = [n]
    short = _ARTICLE.sub("", n)
    if short != n and len(short) > 3:
        out.append(short)
    return out


def tipus(titol: str) -> str:
    t = _norm(titol)
    if re.search(r"anul|modific|rectific|correcci|ampliaci|esmena|nou termini", t):
        return "anul·lacio"
    if t.startswith("alerta"):
        return "alerta"
    if "inici" in t and "procediment" in t:
        return "inici"
    if "sorteig" in t:
        return "sorteig"
    if re.search(r"llist|resultat|afavorit|adjudicataris", t):
        return "llistes"
    return "altres"


def regim(titol: str) -> str | None:
    t = _norm(titol)
    if "lloguer amb opcio" in t:
        return "lloguer amb opció de compra"
    if "dret de superficie" in t:
        return "dret de superfície"
    if "lloguer" in t:
        return "lloguer"
    if re.search(r"\bvenda\b|propietat|compravenda", t):
        return "venda"
    return None


def nombre_habitatges(titol: str) -> int | None:
    m = re.search(r"(\d+)\s+habitatges", titol)
    return int(m.group(1)) if m else None


class MunicipiFinder:
    """Troba el municipi esmentat en un títol a partir de la llista oficial.

    Si n'hi ha més d'un (p. ex. 'Habitatge Metròpolis Barcelona ... de
    Montgat'), es queda amb el que apareix més tard, que en aquests anuncis
    és on són els habitatges.
    """

    def __init__(self, noms: list[str]):
        self.noms = sorted({n for n in list(noms) + EXTRA_MUNICIPIS if n}, key=len, reverse=True)
        self._pats = [
            (n, re.compile(r"(?<![\w·])" + re.escape(v) + r"(?![\w·])", re.I))
            for n in self.noms
            for v in _variants(n)
        ]

    def find(self, titol: str) -> str | None:
        t = re.sub(r"\s+", " ", _ascii(titol))
        # Els noms propis van en majúscula: així 'les' o 'bot' no es confonen amb Les o Bot.
        hits = [
            (m.start(), m.end(), nom)
            for nom, pat in self._pats
            for m in pat.finditer(t)
            if t[m.start()].isupper()
        ]
        # Descarta coincidències que queden dins d'una altra de més llarga.
        hits = [h for h in hits if not any(o[0] <= h[0] and h[1] <= o[1] and o != h for o in hits)]
        if not hits:
            return None
        return max(hits, key=lambda h: (h[0], h[1] - h[0]))[2]


def enrich(item: dict, finder: MunicipiFinder) -> dict:
    titol = item.get("titol", "")
    item["tipus"] = tipus(titol)
    item["regim"] = regim(titol)
    item["habitatges"] = nombre_habitatges(titol)
    item["municipi"] = finder.find(titol)
    return item
