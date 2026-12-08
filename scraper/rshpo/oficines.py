"""Oficines on adreçar-se segons el municipi.

Font oficial: la cita prèvia del Registre de Sol·licitants d'HPO
(apuntate/citaprevia.jsp), que per a cada municipi mostra les oficines que
l'atenen (oficina local, consell comarcal i/o Agència de l'Habitatge).

A sobre s'hi apliquen les correccions de `oficines_locals.json`, per a casos
que la web oficial no recull (p. ex. oficines locals que donen servei a
municipis veïns). Cada correcció indica la font i si està confirmada.
"""

from __future__ import annotations

import html
import json
import re
from pathlib import Path

from .fetch import BASE, Fetcher
from .parse import text

CITA = BASE + "/registre/apuntate/citaprevia.jsp"
PROVINCIES = {8: "Barcelona", 17: "Girona", 25: "Lleida", 43: "Tarragona"}


def parse_province_municipalities(page: str) -> list[dict]:
    m = re.search(r'(?is)<select[^>]*name="ambitos_S".*?</select>', page)
    block = m.group(0) if m else page
    out = []
    for value, name in re.findall(r'(?is)<option value="(\d+)"[^>]*>(.*?)</option>', block):
        name = text(name)
        if value != "0" and name:
            out.append({"codi": int(value), "nom": name})
    return out


def parse_offices(page: str) -> list[dict]:
    """Oficines que apareixen sota el desplegable un cop triat el municipi."""
    i = page.find("Seleccioni un Municipi")
    j = page.find("contenedoraPie", i)
    block = page[i:j] if i >= 0 else ""
    block = re.sub(r"(?is)<select.*?</select>", " ", block, count=1)
    block = re.sub(r"(?is)<(script|style).*?</\1>", " ", block)
    # Cada oficina és un bloc: NOM / adreça - ciutat / comarca / Tel. : xxx
    flat = html.unescape(re.sub(r"<[^>]+>", "\n", block))
    lines = [re.sub(r"\s+", " ", l).strip() for l in flat.split("\n")]
    lines = [l for l in lines if l and l != "-" and not l.startswith("Seleccioni")]
    offices, cur = [], []
    for line in lines:
        cur.append(line)
        if line.lower().startswith("tel"):
            offices.append(cur)
            cur = []
    out = []
    for o in offices:
        tel = re.sub(r"(?i)^tel\.?\s*:?\s*", "", o[-1]).strip()
        rest = o[:-1]
        nom = rest[0] if rest else ""
        adreca = rest[1] if len(rest) > 1 else ""
        comarca = rest[2] if len(rest) > 2 else ""
        ciutat = ""
        if " - " in adreca:
            adreca, ciutat = [p.strip() for p in adreca.rsplit(" - ", 1)]
        tipus = "agencia" if "AGÈNCIA DE L'HABITATGE" in nom.upper() else (
            "comarcal" if re.search(r"(?i)consell comarcal", nom) else "local")
        out.append({"nom": nom, "adreca": adreca, "ciutat": ciutat, "comarca": comarca,
                    "telefon": tel, "tipus": tipus, "font": "registresolicitants.cat"})
    return out


def scrape(f: Fetcher) -> dict:
    result: dict = {}
    for prov in PROVINCIES:
        muns = parse_province_municipalities(f.get(f"{CITA}?idProvincia={prov}"))
        for m in muns:
            try:
                offices = parse_offices(f.get(f"{CITA}?&ambitos_S={m['codi']}&idProvincia={prov}"))
            except RuntimeError as err:
                print(err)
                continue
            result[m["nom"]] = {"codi": m["codi"], "provincia": PROVINCIES[prov], "oficines": offices}
    return result


def apply_overrides(data: dict, overrides_path: Path) -> dict:
    """Afegeix les oficines de `oficines_locals.json` al davant de les oficials."""
    if not overrides_path.exists():
        return data
    extra = json.loads(overrides_path.read_text(encoding="utf-8"))
    rp = extra.get("registre_propi", {})
    for mun in rp.get("municipis", []):
        row = data.setdefault(mun, {"oficines": []})
        row["registre_propi"] = {"nota": rp.get("nota"), "font": rp.get("font")}
    for office in extra.get("oficines", []):
        entry = {k: v for k, v in office.items() if k != "municipis"}
        entry.setdefault("tipus", "local")
        for mun in office.get("municipis", []):
            row = data.setdefault(mun, {"oficines": []})
            row["oficines"] = [entry] + [o for o in row["oficines"] if o.get("nom") != entry.get("nom")]
    return data
