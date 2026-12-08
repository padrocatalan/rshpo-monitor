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
    """Oficines que apareixen sota el desplegable un cop triat el municipi.

    Cada oficina és un <ul>: <li>NOM</li> i després línies <br> amb l'adreça
    ('carrer - ciutat'), la comarca, i opcionalment 'Tel. :', 'Fax:' i 'Url:'.
    """
    i = page.find("Seleccioni un Municipi")
    j = page.find("contenedoraPie", i)
    block = page[i:j] if i >= 0 else ""
    out = []
    for ul in re.findall(r"(?is)<ul\b[^>]*>(.*?)</ul>", block):
        li = re.search(r"(?is)<li\b[^>]*>(.*?)</li>", ul)
        if not li:
            continue
        nom = text(li.group(1))
        url = re.search(r"irWebDelegacion\('([^']+)'\)", ul)
        rest = ul[li.end():]
        lines = [text(x) for x in re.split(r"(?i)<br\s*/?>", rest)]
        lines = [x for x in lines if x]
        tel = fax = ""
        info = []
        for line in lines:
            low = line.lower()
            if low.startswith("tel"):
                tel = re.sub(r"(?i)^tel\.?\s*:?\s*", "", line).strip()
                m_fax = re.search(r"(?i)\s*fax\.?\s*:?\s*(.*)$", tel)
                if m_fax:  # "93 864 12 10 Fax: 93 867 03 36"
                    fax = fax or m_fax.group(1).strip()
                    tel = tel[: m_fax.start()].strip()
            elif low.startswith("fax"):
                fax = re.sub(r"(?i)^fax\.?\s*:?\s*", "", line).strip()
            elif low.startswith("url"):
                continue
            else:
                info.append(line)
        adreca = info[0] if info else ""
        comarca = info[1] if len(info) > 1 else ""
        ciutat = ""
        if " - " in adreca:
            adreca, ciutat = [p.strip() for p in adreca.rsplit(" - ", 1)]
        elif comarca and len(info) == 2:
            ciutat = comarca
        web = None
        if url:
            web = url.group(1)
            if not web.startswith("http"):
                web = "https://" + web
        up = nom.upper()
        tipus = "agencia" if "AGÈNCIA DE L'HABITATGE" in up else (
            "comarcal" if re.search(r"(?i)consell comarcal|comarcal", nom) else "local")
        office = {"nom": nom, "adreca": adreca, "ciutat": ciutat.title() if ciutat.isupper() else ciutat,
                  "comarca": comarca, "telefon": tel, "tipus": tipus, "font": "registresolicitants.cat"}
        if fax:
            office["fax"] = fax
        if web:
            office["web"] = web
        out.append(office)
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


TELEFON_AGENCIA = "012"
ORDRE = {"local": 0, "comarcal": 1, "agencia": 2}


def apply_rules(data: dict) -> dict:
    """Regles d'atenció que el directori oficial no reflecteix.

    - Si el municipi té oficina local d'habitatge, és la que li correspon: no s'hi mostra el
      consell comarcal (la cita prèvia oficial els llista tots dos).
    - L'Agència de l'Habitatge s'atén per telèfon al 012.
    - Ordre: primer la local, després la comarcal i, al final, l'Agència.
    """
    for row in data.values():
        ofs = row.get("oficines", [])
        if any(o.get("tipus") == "local" for o in ofs):
            ofs = [o for o in ofs if o.get("tipus") != "comarcal"]
        for o in ofs:
            if o.get("tipus") == "agencia":
                o["telefon"] = TELEFON_AGENCIA
                o["nom"] = "Agència de l'Habitatge de Catalunya"
                o["nota"] = "Informació general per telèfon al 012 (atenció ciutadana de la Generalitat)."
        row["oficines"] = sorted(ofs, key=lambda o: ORDRE.get(o.get("tipus"), 3))
    return data
