from pathlib import Path

from rshpo import classify, feeds, gencat, parse, telegram

FIX = Path(__file__).parent / "fixtures"


def read(name: str) -> str:
    return (FIX / name).read_text(encoding="utf-8")


def test_news_list():
    items = parse.parse_news_list(read("noticies_llista.html"))
    assert len(items) == 5
    assert items[0] == {
        "id": 11125,
        "data": "2026-12-04",
        "titol": items[0]["titol"],
    }
    assert items[0]["titol"].startswith("AVÍS: Anul·lació")
    assert parse.news_last_page(read("noticies_llista.html")) == 11


def test_news_detail_with_pdf():
    d = parse.parse_news_detail(read("noticia_detall.html"))
    assert d["data"] == "2026-12-04"
    assert "Montgat" in d["titol"]
    assert d["cos"] == ""
    assert d["documents"][0]["nom"] == "Document"
    assert d["documents"][0]["url"].startswith("https://www.registresolicitants.cat/files/File/2026-11-30%20BASES")


def test_news_detail_alert_without_docs():
    d = parse.parse_news_detail(read("noticia_alerta.html"))
    assert d["titol"].startswith("ALERTA")
    assert d["documents"] == []
    assert "<" not in d["cos"]


def test_municipalities_and_open_index():
    page = read("sorteigs_index.html")
    muns = parse.parse_municipalities(page)
    assert len(muns) > 900
    assert {"codi": 967, "nom": "Montgat"} in muns
    idx = parse.parse_open_index(page)
    assert {"ambit": 1725, "nom": "Reus"} in idx
    assert len(idx) == len({i["ambit"] for i in idx})


def test_procedures_reus():
    procs = parse.parse_procedures(read("sorteigs_reus.html"))
    assert [p["estat"] for p in procs] == ["actiu", "tancat", "tancat"]
    act = procs[0]
    assert act["titol"] == "CARRER BERNAT TORROJA"
    assert act["municipi"] == "Reus"
    assert act["limit_inscripcio"] == "2024-03-18"
    assert act["llistats_definitius"] == "2024-04-22"
    assert [d["nom"] for d in act["documents"]] == ["LLISTES PROVISIONALS", "LLISTES DEFINITIVES", "RESULTAT SORTEIG"]
    assert list(act["columnes"]) == ["bases"]
    closed = procs[1]
    assert closed["data_sorteig"] == "2011-03-02"
    assert closed["tipologia"] == ["PROPIETAT DE PREU CONCERTAT"]
    assert closed["columnes"]["resultat_sorteig"][0]["tipus"] == "llistat_web"


def test_procedures_without_closed():
    procs = parse.parse_procedures(read("sorteigs_pobla.html"))
    assert len(procs) == 1
    assert procs[0]["municipi"] == "La Pobla de Segur"


def test_classify():
    finder = classify.MunicipiFinder(["Barcelona", "Montgat", "Girona", "Llinars del Vallès", "Badalona"])
    t = ("Anunci Inici Procediment d’Adjudicació d’habitatges d'HPO en règim de lloguer promoguts per "
         "Habitatge Metròpolis Barcelona, S.A., situats al carrer Joanot Martorell, 10-14, de Montgat.")
    assert finder.find(t) == "Montgat"
    assert classify.tipus(t) == "inici"
    assert classify.regim(t) == "lloguer"
    t2 = "ALERTA: Propera adjudicació d'habitatges d'HPO de venda promoguts per URBELAN a Llinars del Vallès."
    assert finder.find(t2) == "Llinars del Vallès"
    assert classify.tipus(t2) == "alerta"
    assert classify.regim(t2) == "venda"
    t3 = "Anunci Inici Procediment d'Adjudicació de 48 habitatges d'HPO en règim de lloguer al municipi de Girona."
    assert classify.nombre_habitatges(t3) == 48
    assert classify.tipus("AVÍS: Anul·lació de l’alerta del procediment ... a Badalona") == "anul·lacio"
    assert classify.tipus("Esmena de l’Anunci Inici Procediment d'Adjudicació ... de Martorell.") == "anul·lacio"


def test_municipi_variants():
    finder = classify.MunicipiFinder(["El Prat de Llobregat", "Arenys de Mar", "Les", "Sant Joan de les Abadesses"])
    assert finder.find("135 habitatges al municipi del Prat de Llobregat.") == "El Prat de Llobregat"
    assert finder.find("promoguts per METROVACESA al municipi d’Arenys de Mar.") == "Arenys de Mar"
    assert finder.find("12 habitatges al municipi de Barcelona.") == "Barcelona"
    assert finder.find("habitatges de les promocions de lloguer") is None
    assert finder.find("habitatges a Sant Joan de les Abadesses") == "Sant Joan de les Abadesses"


def test_gencat_actualitat():
    items = gencat.parse_actualitat(read("gencat_actualitat.html"))
    assert len(items) == 10
    assert all(i["titol"] and i["url"].startswith("http") for i in items)
    assert any(i["data"] == "2026-11-25" and "460 habitatges" in i["titol"] for i in items)
    assert any(i["rellevant_hpo"] for i in items)


def test_gencat_fingerprint_ignores_layout():
    page = read("gencat_ingressos.html")
    assert "límit d'ingressos" in gencat.main_text(page)
    assert gencat.fingerprint(page) == gencat.fingerprint(page.replace("<body", "<body data-x='1'"))


def test_feed_and_telegram_format():
    ev = {"id": "anunci_nou:1", "tipus": "anunci_nou", "etiqueta": "Nou anunci", "titol": "Prova <&>",
          "municipi": "Sant Boi de Llobregat", "regim": "lloguer", "url": "https://x/a?b=1&c=2",
          "detectat": "2026-12-08T10:00:00Z"}
    xml = feeds.atom("t", "urn:t", "https://s", "https://s/f.xml", [ev])
    assert "Prova &lt;&amp;&gt;" in xml and 'term="Sant Boi de Llobregat"' in xml
    msg = telegram.format_message(ev)
    assert "#sant_boi_de_llobregat" in msg and "&lt;&amp;&gt;" in msg
    assert feeds.slug("L'Ampolla") == "l-ampolla"


def test_modalitat_qualificacio_promotor():
    assert classify.modalitat("EN LLOGUER AMB OPCIÓ DE COMPRA") == "opcio_compra"
    assert classify.modalitat("PROPIETAT DE PREU CONCERTAT") == "compra"
    assert classify.modalitat("habitatges d'HPO amb dret de superfície") == "dret_superficie"
    assert classify.modalitat("en règim de lloguer al municipi de Girona") == "lloguer"
    assert classify.qualificacio("PROPIETAT DE RÈGIM GENERAL") == "general"
    t = "ALERTA: Propera adjudicació d'habitatges d'HPO de venda promoguts per URBELAN PROYECTOS E INVERSIONES, SL a Llinars del Vallès."
    assert classify.promotor(t) == "URBELAN PROYECTOS E INVERSIONES, SL"
    assert classify.tipus_promotor("l'IMPSOL") == "public"
    assert classify.tipus_promotor("Habitatge Metròpolis Barcelona, S.A") == "public"
    assert classify.tipus_promotor("la Fundació Privada Salas") == "social"
    assert classify.tipus_promotor("METROVACESA, S.A") == "privat"


def test_oficines(tmp_path):
    import json

    from rshpo import oficines

    offs = oficines.parse_offices(read("citaprevia_llinars.html"))
    assert [o["tipus"] for o in offs] == ["agencia", "comarcal"]
    assert offs[1]["nom"] == "Consell Comarcal del Vallès Oriental"
    assert offs[1]["ciutat"] == "Granollers" and offs[1]["telefon"] == "938 600 700"
    over = tmp_path / "o.json"
    over.write_text(json.dumps({
        "registre_propi": {"municipis": ["Badalona"], "nota": "propi"},
        "oficines": [{"nom": "Oficina X", "municipis": ["Llinars del Vallès"], "confirmat": False}],
    }))
    data = oficines.apply_overrides({"Llinars del Vallès": {"oficines": offs}}, over)
    assert data["Llinars del Vallès"]["oficines"][0]["nom"] == "Oficina X"
    assert len(data["Llinars del Vallès"]["oficines"]) == 3
    assert data["Badalona"]["registre_propi"]["nota"] == "propi"


def test_oficines_girona_sense_telefon():
    from rshpo import oficines

    offs = oficines.parse_offices(read("citaprevia_agullana.html"))
    assert [o["tipus"] for o in offs] == ["agencia", "comarcal"]
    assert offs[1]["ciutat"] == "Figueres" and offs[1]["adreca"] == "Carrer Nou, 48"
    assert all("Fax" not in o["nom"] for o in offs)


def test_ingressos():
    secs = gencat.parse_ingressos(read("gencat_ingressos.html"))
    assert [len(s["blocs"]) for s in secs] == [7, 8, 4, 4, 3]
    actual = secs[0]["blocs"][0]
    assert secs[0]["titol"].startswith("1. Habitatges qualificats a partir del 27 de febrer de 2025")
    assert actual["vegades"] == 2.5 and actual["files"]["Totes"][0] == 32073.93
    d75 = secs[1]["blocs"][1]
    assert "règim especial" in d75["titol"] and set(d75["files"]) == {"Zona A", "Zona B", "Zona C", "Zona D"}
    assert secs[3]["blocs"][0]["indicador"] == "IPREM" and len(secs[3]["blocs"][0]["columnes"]) == 5


def test_zones():
    zones = gencat.parse_zones_xlsx((FIX / "taula_zones.xlsx").read_bytes())
    assert len(zones) > 900
    assert zones["Barcelona"]["zona"] == "A" and zones["Barcelona"]["ptsh"] == "ADFA 1"
    noms = ["El Masnou", "Bigues I Riells", "Ager (Àger)", "Calonge", "Es Bòrdes", "Llinars del Vallès"]
    m = gencat.zones_per_municipis(zones, noms)
    assert set(m) == set(noms)
    assert m["El Masnou"]["nom_oficial"] == "Masnou, el"
    assert m["Calonge"]["nom_oficial"] == "Calonge i Sant Antoni"


def test_fingerprint_ignora_data_del_registre():
    a = "<html><body><p>dimarts, 08 de desembre 2026</p><p>Requisits: ser major d'edat.</p></body></html>"
    b = a.replace("dimarts, 08 de desembre", "dimecres, 09 de desembre")
    assert gencat.fingerprint(a) == gencat.fingerprint(b)
    assert gencat.fingerprint(a) != gencat.fingerprint(a.replace("major", "menor"))


def test_regles_oficines():
    from rshpo.oficines import apply_rules
    data = {
        "Granollers": {"oficines": [
            {"nom": "AGÈNCIA DE L'HABITATGE DE CATALUNYA", "tipus": "agencia", "telefon": "93 228 72 00"},
            {"nom": "Granollers Promocions SA", "tipus": "local", "telefon": "93 860 12 00"},
            {"nom": "Consell Comarcal del Vallès Oriental", "tipus": "comarcal", "telefon": "938 600 700"}]},
        "Aiguafreda": {"oficines": [
            {"nom": "AGÈNCIA DE L'HABITATGE DE CATALUNYA", "tipus": "agencia", "telefon": "93 228 72 00"},
            {"nom": "Consell Comarcal del Vallès Oriental", "tipus": "comarcal"}]},
    }
    out = apply_rules(data)
    assert [o["tipus"] for o in out["Granollers"]["oficines"]] == ["local", "agencia"]
    assert out["Granollers"]["oficines"][1]["telefon"] == "012"
    assert [o["tipus"] for o in out["Aiguafreda"]["oficines"]] == ["comarcal", "agencia"]
