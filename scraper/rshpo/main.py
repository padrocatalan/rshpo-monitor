"""Execució completa: descarrega, compara amb l'estat anterior, desa i avisa.

Ús:  python -m rshpo.main --data ../web/data --feeds ../web/feeds
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path

from . import classify, feeds, gencat, oficines, parse, telegram
from .fetch import BASE, Fetcher

NEWS_LIST = BASE + "/registre/noticias/03_noticias.jsp"
NEWS_DETAIL = BASE + "/registre/noticias/03_noticias_detalle.jsp?idNoticia={}"
SORTEOS = BASE + "/registre/apuntate/01_sorteos.jsp"

ETIQUETES = {
    "anunci_nou": "Nou anunci al Registre",
    "procediment_nou": "Nou procediment d'adjudicació obert",
    "document_nou": "Nou document en un procediment",
    "procediment_tancat": "Procediment tancat",
    "gencat_noticia": "Notícia d'habitatge (Generalitat)",
    "gencat_pagina": "Pàgina de referència actualitzada",
}


def now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def load(path: Path, default):
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return default


def save(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def proc_id(ambit: int, p: dict) -> str:
    key = f"{ambit}|{p.get('municipi', '')}|{p.get('titol', '')}".lower()
    return hashlib.sha1(key.encode()).hexdigest()[:12]


def event(tipus: str, ident: str, titol: str, **kw) -> dict:
    e = {"id": f"{tipus}:{ident}", "tipus": tipus, "etiqueta": ETIQUETES[tipus], "titol": titol, "detectat": now()}
    e.update({k: v for k, v in kw.items() if v is not None})
    return e


# --------------------------------------------------------------------------


def update_news(f: Fetcher, prev: list[dict], finder, max_pages: int) -> tuple[list[dict], list[dict]]:
    known = {a["id"]: a for a in prev}
    new_items: list[dict] = []
    page_no, last = 1, 1
    while page_no <= min(max_pages, last):
        page = f.get(f"{NEWS_LIST}?numpagactual={page_no}")
        last = parse.news_last_page(page)
        items = parse.parse_news_list(page)
        fresh = [i for i in items if i["id"] not in known]
        new_items.extend(fresh)
        if prev and not fresh:
            break  # La resta ja la tenim.
        page_no += 1

    events = []
    for item in new_items:
        detail = parse.parse_news_detail(f.get(NEWS_DETAIL.format(item["id"])))
        item["documents"] = detail["documents"]
        item["cos"] = detail["cos"] if detail["cos"] != item["titol"] else ""
        item["url"] = NEWS_DETAIL.format(item["id"])
        item["detectat"] = now()
        classify.enrich(item, finder)
        known[item["id"]] = item
        doc_url = item["documents"][0]["url"] if item["documents"] else item["url"]
        events.append(
            event(
                "anunci_nou", str(item["id"]), item["titol"], data=item["data"], url=doc_url,
                municipi=item["municipi"], regim=item["regim"], modalitat=item.get("modalitat"),
                text=item["cos"] or None,
            )
        )
    # Tornem a classificar tot l'històric: així les millores del classificador s'hi apliquen.
    for item in known.values():
        classify.enrich(item, finder)
    allnews = sorted(known.values(), key=lambda a: (a.get("data") or "", a["id"]), reverse=True)
    return allnews, events


def update_procedures(f: Fetcher, prev: list[dict]) -> tuple[list[dict], list[dict], list[dict]]:
    index = f.get(SORTEOS)
    municipis = parse.parse_municipalities(index)
    ambits = parse.parse_open_index(index)
    old = {p["id"]: p for p in prev}
    current: dict[str, dict] = {}
    events = []
    for amb in ambits:
        for p in parse.parse_procedures(f.get(f"{SORTEOS}?&ambito={amb['ambit']}")):
            p["ambit"] = amb["ambit"]
            p["id"] = proc_id(amb["ambit"], p)
            p["url"] = f"{SORTEOS}?&ambito={amb['ambit']}"
            tip = " ".join(p.get("tipologia") or [])
            p["modalitat"] = classify.modalitat(tip)
            p["qualificacio"] = classify.qualificacio(tip)
            before = old.get(p["id"])
            p["detectat"] = before.get("detectat", now()) if before else now()
            current[p["id"]] = p
            label = f"{p.get('municipi', '')} · {p['titol']}"
            regim = ", ".join(p.get("tipologia") or []) or None
            common = {"url": p["url"], "municipi": p.get("municipi"), "proc": p["id"], "modalitat": p["modalitat"]}
            if not before:
                if p["estat"] == "actiu":
                    events.append(event("procediment_nou", p["id"], label, regim=regim, text=_terminis(p), **common))
                continue
            if before.get("estat") == "actiu" and p["estat"] == "tancat":
                events.append(event("procediment_tancat", p["id"], label, **common))
            old_urls = {u["url"] for u in _all_links(before)}
            for doc in _all_links(p):
                if doc["url"] not in old_urls:
                    events.append(event("document_nou", f"{p['id']}:{hashlib.sha1(doc['url'].encode()).hexdigest()[:8]}",
                                        label, text=f"Nou document: {doc.get('nom', 'document')}",
                                        **dict(common, url=doc["url"])))
    # Els procediments que ja no surten a cap pàgina es mantenen com a "retirat".
    for pid, p in old.items():
        if pid not in current:
            p = dict(p, estat="retirat")
            current[pid] = p
    procs = sorted(current.values(), key=lambda p: (p["estat"] != "actiu", p.get("municipi", ""), p["titol"]))
    return procs, events, municipis


def _all_links(p: dict) -> list[dict]:
    links = list(p.get("documents", []))
    for name, items in p.get("columnes", {}).items():
        for it in items:
            links.append({"nom": name.replace("_", " "), "url": it["url"]})
    return links


def _terminis(p: dict) -> str:
    parts = []
    if p.get("limit_inscripcio"):
        parts.append(f"Límit d'inscripció: {p['limit_inscripcio']}")
    if p.get("data_sorteig"):
        parts.append(f"Sorteig: {p['data_sorteig']}")
    return " · ".join(parts)


FP_VERSIO = 2


def update_gencat(f: Fetcher, prev: dict) -> tuple[dict, list[dict]]:
    events = []
    old_news = {n["id"] for n in prev.get("actualitat", [])}
    news = gencat.parse_actualitat(f.get(gencat.ACTUALITAT))
    for n in news:
        n["detectat"] = now()
        if n["id"] not in old_news and n["rellevant_hpo"]:
            events.append(event("gencat_noticia", n["id"], n["titol"], url=n["url"], data=n["data"], text=n["resum"]))
    merged = {n["id"]: n for n in prev.get("actualitat", [])}
    merged.update({n["id"]: n for n in news if n["id"] not in merged})
    actualitat = sorted(merged.values(), key=lambda n: n.get("data") or "", reverse=True)[:60]

    pagines = dict(prev.get("pagines", {}))
    for key, (titol, path) in gencat.PAGINES_REFERENCIA.items():
        url = path if path.startswith("http") else gencat.GENCAT + path
        try:
            page = f.get(url)
        except RuntimeError as err:
            print(err)
            continue
        fp = gencat.fingerprint(page)
        info = pagines.get(key, {})
        # Si canvia la manera de calcular l'empremta (FP_VERSIO), no és un canvi de la pàgina.
        changed = info.get("hash") and info.get("v") == FP_VERSIO and info["hash"] != fp
        pagines[key] = {
            "titol": titol,
            "font": "registre" if key.startswith("registre-") else "generalitat",
            "url": url,
            "hash": fp,
            "v": FP_VERSIO,
            "comprovat": now(),
            "canviat": now() if changed else info.get("canviat"),
            "resum": gencat.main_text(page)[:400],
        }
        if changed:
            apartats = gencat.APARTATS.get(key, [])
            ev = event("gencat_pagina", f"{key}:{fp}", titol, url=url,
                       text="Ha canviat aquesta pàgina oficial. Revisa si t'afecta.")
            ev["apartats"] = apartats
            events.append(ev)
    if not prev:
        events = []  # Primera lectura: tot seria "nou", però no és una novetat.
    return {"actualitat": actualitat, "pagines": pagines}, events


# --------------------------------------------------------------------------


def write_feeds(feeds_dir: Path, events: list[dict], site_url: str) -> None:
    feeds_dir.mkdir(parents=True, exist_ok=True)
    base = site_url.rstrip("/") + "/feeds/"
    (feeds_dir / "tot.xml").write_text(
        feeds.atom("Pisos de Protecció Oficial · Tots els avisos", "urn:rshpo:tot", site_url, base + "tot.xml", events), "utf-8"
    )
    gen = [e for e in events if e["tipus"].startswith("gencat")]
    (feeds_dir / "generalitat.xml").write_text(
        feeds.atom("Pisos de Protecció Oficial · Notícies de la Generalitat", "urn:rshpo:gencat", site_url,
                   base + "generalitat.xml", gen), "utf-8"
    )
    by_mun: dict[str, list[dict]] = {}
    for e in events:
        if e.get("municipi"):
            by_mun.setdefault(e["municipi"], []).append(e)
    mdir = feeds_dir / "municipi"
    mdir.mkdir(exist_ok=True)
    for mun, evs in by_mun.items():
        s = feeds.slug(mun)
        (mdir / f"{s}.xml").write_text(
            feeds.atom(f"Pisos de Protecció Oficial · {mun}", f"urn:rshpo:municipi:{s}", site_url,
                       f"{base}municipi/{s}.xml", evs), "utf-8"
        )


OVERRIDES = Path(__file__).resolve().parent.parent / "oficines_locals.json"


def update_oficines(f: Fetcher | None, data_dir: Path) -> int:
    """Descarrega (si f no és None) i fusiona les oficines amb les correccions locals."""
    raw_path = data_dir / "oficines_oficial.json"
    if f is not None:
        raw = oficines.scrape(f)
        if len(raw) > 900:  # Només desem una descàrrega completa.
            save(raw_path, raw)
    raw = load(raw_path, {})
    if not raw:
        return 0
    merged = oficines.apply_rules(oficines.apply_overrides(json.loads(json.dumps(raw)), OVERRIDES))
    save(data_dir / "oficines.json", merged)
    return len(merged)


def update_ingressos(f: Fetcher, data_dir: Path) -> bool:
    """Límits d'ingressos i zones per a la calculadora. Si falla, es manté l'anterior."""
    try:
        seccions = gencat.parse_ingressos(f.get(gencat.GENCAT + gencat.INGRESSOS_PATH))
        zones = gencat.parse_zones_xlsx(f.get_bytes(gencat.ZONES_XLSX))
    except (RuntimeError, KeyError, ValueError) as err:  # xlsx o pàgina inesperats
        print("ingressos:", err)
        return False
    if not seccions or len(zones) < 900:
        print("ingressos: dades incompletes, es mantenen les anteriors")
        return False
    save(data_dir / "ingressos.json", {
        "actualitzat": now(),
        "font": gencat.GENCAT + gencat.INGRESSOS_PATH,
        "font_zones": gencat.ZONES_XLSX,
        "seccions": seccions,
        "municipis": gencat.zones_per_municipis(zones, [m if isinstance(m, str) else m.get("nom", "")
                                                        for m in load(data_dir / "municipis.json", [])]
                                                + classify.EXTRA_MUNICIPIS),
    })
    return True


def run(data_dir: Path, feeds_dir: Path, max_pages: int, site_url: str, notify: bool) -> dict:
    f = Fetcher(delay=float(os.environ.get("RSHPO_DELAY", "1.5")))
    update_oficines(None, data_dir)
    prev_news = load(data_dir / "anuncis.json", [])
    prev_procs = load(data_dir / "procediments.json", [])
    prev_gencat = load(data_dir / "generalitat.json", {})
    prev_events = load(data_dir / "esdeveniments.json", [])
    bootstrap = not prev_news

    procs, ev_procs, municipis = update_procedures(f, prev_procs)
    if municipis:
        save(data_dir / "municipis.json", municipis)
    else:
        municipis = load(data_dir / "municipis.json", [])
    finder = classify.MunicipiFinder([m["nom"] for m in municipis])

    news, ev_news = update_news(f, prev_news, finder, max_pages=max_pages)
    gen, ev_gen = update_gencat(f, prev_gencat)
    if not (data_dir / "ingressos.json").exists() or any(
        e["id"].split(":")[1] in ("ingressos-hpo", "zones-hpo") for e in ev_gen if e["tipus"] == "gencat_pagina"
    ):
        update_ingressos(f, data_dir)

    canvis = [e for e in ev_gen if e["tipus"] == "gencat_pagina"]
    if canvis and os.environ.get("RSHPO_CANVIS_FONTS"):
        # El workflow n'obre una tasca (issue) perquè algú revisi els textos de la web.
        Path(os.environ["RSHPO_CANVIS_FONTS"]).write_text(json.dumps(canvis, ensure_ascii=False, indent=1), "utf-8")
    new_events = ev_news + ev_procs + ev_gen
    if bootstrap:
        # Primera execució: no són novetats reals, només l'històric.
        for e in new_events:
            e["inicial"] = True
        new_events = [e for e in new_events if e["tipus"] in ("anunci_nou", "procediment_nou")]
    seen = {e["id"] for e in prev_events}
    new_events = [e for e in new_events if e["id"] not in seen]
    events = sorted(new_events + prev_events, key=lambda e: (e.get("detectat", ""), e.get("data") or ""), reverse=True)[:500]

    save(data_dir / "anuncis.json", news)
    save(data_dir / "procediments.json", procs)
    save(data_dir / "generalitat.json", gen)
    save(data_dir / "esdeveniments.json", events)
    meta = {
        "actualitzat": now(),
        "peticions": f.requests,
        "nous_esdeveniments": len(new_events),
        "anuncis": len(news),
        "procediments_actius": sum(1 for p in procs if p["estat"] == "actiu"),
        "inicial": bootstrap,
    }
    save(data_dir / "meta.json", meta)
    write_feeds(feeds_dir, events, site_url)

    if not bootstrap and new_events and os.environ.get("RSHPO_NOUS_EVENTS"):
        # El workflow els envia al servei d'avisos push (Cloudflare Worker), que filtra per perfil.
        Path(os.environ["RSHPO_NOUS_EVENTS"]).write_text(json.dumps(new_events, ensure_ascii=False), "utf-8")
    if notify and not bootstrap and new_events:
        meta["telegram_enviats"] = telegram.send(new_events)
    return meta


def main() -> None:
    ap = argparse.ArgumentParser(description="Monitor no oficial del RSHPO")
    ap.add_argument("--data", default="web/data", type=Path)
    ap.add_argument("--feeds", default="web/feeds", type=Path)
    ap.add_argument("--max-pages", default=int(os.environ.get("RSHPO_MAX_PAGES", "40")), type=int,
                    help="Pàgines d'anuncis a llegir com a màxim (5 anuncis per pàgina)")
    ap.add_argument("--site-url", default=os.environ.get("RSHPO_SITE_URL", "https://example.org/rshpo"))
    ap.add_argument("--no-notify", action="store_true")
    ap.add_argument("--oficines", action="store_true",
                    help="Torna a descarregar el directori d'oficines (≈950 peticions; un cop al mes n'hi ha prou)")
    args = ap.parse_args()
    if args.oficines:
        fo = Fetcher(delay=float(os.environ.get("RSHPO_DELAY", "1.0")))
        n = update_oficines(fo, args.data)
        ok = update_ingressos(fo, args.data)
        print(json.dumps({"oficines_municipis": n, "ingressos": ok}))
        return
    meta = run(args.data, args.feeds, args.max_pages, args.site_url, notify=not args.no_notify)
    print(json.dumps(meta, ensure_ascii=False))


if __name__ == "__main__":
    main()
