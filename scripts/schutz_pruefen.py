"""Schutzgebiete für die Action „Kartendienste prüfen“ (aufgerufen aus dienste_pruefen.py).

pruefe_schutz: bundesweite Dienste aus dienste/schutzgebiete.js (BfN, BfG, BGR), notfalls über Ausweich-Adressen.
pruefe_schutz_laender: Dienste der Länder aus dienste/schutz_laender.js. Fehlt die Ebene, wird sie über die Suchwörter
gefunden. Für Länder ohne Dienst sucht katalog_kandidaten im GDI-DE-Geodatenkatalog (CSW) nach passenden WMS;
die Treffer stehen nur im Bericht und werden nicht selbst eingetragen.
"""
import json, math, os, re, urllib.parse
R = 6378137.0
import xml.etree.ElementTree as ET
from klick_pruefen import klick
from gebiet_finden import punkt_im_gebiet, im_land
from dienste_pruefen import INFO_FORMATE, BAUM, capabilities, pruefe, hole, mit_parametern, fehlertext

CSW = "https://gdk.gdi-de.org/gdi-de/srv/ger/csw"
DE = [47.27, 5.87, 55.06, 15.04]   # Rahmen Deutschland [süd, west, nord, ost]


def land_rahmen():
    """Je Land (und „DE“ für ganz Deutschland) bbox und Prüfung „Punkt im Land“ aus grenzen/laender.json
    (von der Action „Bahnkilometer aktualisieren“ erzeugt)."""
    try:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "grenzen", "laender.json"), encoding="utf-8") as f:
            la = json.load(f)["laender"]
    except Exception:
        return {"DE": {"bbox": DE, "drin": None}}
    out = {k: {"bbox": v["bbox"], "drin": im_land(v["p"])} for k, v in la.items()}
    out["DE"] = {"bbox": DE, "drin": im_land([poly for v in la.values() for poly in v["p"]])}
    return out


def gebiet_zeile(wer, was, r, cfg, rahmen, test=None, formate=(), ebenen=""):
    """Bericht: Klick an einem Punkt in einem Gebiet (im Land), damit die echten Felder und Werte sichtbar werden.
    Findet sich keiner, mit test (flächendeckende Karten wie BÜK 200) der Klick am Testpunkt mit Werten."""
    url, v, kopf = r.get("url") or cfg["url"], r.get("version") or cfg.get("version"), f"| {wer} | {was}: Klick in einem Gebiet | 🔎 | "
    if cfg.get("crs") == "EPSG:4326":
        return kopf + "nicht geprüft (Dienst ohne Web Mercator) |"
    try:
        ll, grund = punkt_im_gebiet(url, r["layers"], v, rahmen["bbox"], rahmen["drin"]), "kein eingefärbtes Gebiet im Kartenbild gefunden"
    except Exception as e:
        ll, grund = None, f"Kartenbild nicht lesbar ({str(e)[:200].replace('|', '/').replace('<', '&lt;')})"
    if not ll and test:   # flächendeckende Karte: am Testpunkt muss ein Treffer kommen, sonst alle Formate versuchen
        grund += f"; am Testpunkt {test[0]}, {test[1]}: " + klick(url, r["layers"], r.get("info"), v, test, werte=True)
        if "kein Gebiet" in grund:
            grund += "".join(f"<br>mit {f}: " + klick(url, r["layers"], f, v, test, werte=True) for f in formate if f != r.get("info"))
            grund += f"<br>Ebenen: {ebenen or '–'}"
    if not ll:
        return kopf + grund + " |"
    return kopf + f"Punkt {ll[0]}, {ll[1]}: " + klick(url, r["layers"], r.get("info"), v, ll, werte=True) + " |"


def liste(angeboten, alle):
    """Angebotene Ebenen für den Bericht: alle, wenn die Ebene gesucht wird, sonst die ersten 40."""
    if alle or len(angeboten) <= 40:
        return ", ".join(angeboten)
    return ", ".join(angeboten[:40]) + f" … ({len(angeboten) - 40} weitere)"


def zeichen(r):
    return "✅" if r["ok"] and not r["meldung"] else ("🔁" if r["ok"] else "❌")


def pruefe_schutz(sd):
    """Je Dienst das Format der Klick-Abfrage, jede Kategorie am Testpunkt ihres Dienstes."""
    erg, zeilen, probleme = {"dienste": {}, "kategorien": {}}, [], 0
    urls, rahmen, formate = {}, land_rahmen(), {}
    for d, c in sd["dienste"].items():
        erg["dienste"][d] = {"info": c.get("info")}
        urls[d] = c["url"]
        for u in [c["url"]] + c.get("alternativen", []):   # erste Adresse, die Capabilities liefert
            try:
                _, _, info = capabilities(dict(c, url=u))
            except Exception as e:
                print(f"Schutzgebiete {d}: {u} nicht lesbar ({e})", flush=True)
                continue
            erg["dienste"][d]["info"] = next((f for f in INFO_FORMATE if f in info), c.get("info"))
            formate[d] = [f for f in INFO_FORMATE + ["text/html"] if f in info]
            if u != c["url"]:
                erg["dienste"][d]["url"] = urls[d] = u
            break
    for k in sd["kategorien"]:
        c = dict(sd["dienste"][k["dienst"]], url=urls[k["dienst"]])
        cfg = {"url": c["url"], "version": c.get("version", "1.3.0"), "layers": k["layers"], "suche": k.get("suche")}
        r = pruefe(cfg, c.get("test") or [51.16, 10.45])
        erg["kategorien"][k["id"]] = r
        z = zeichen(r)
        angeboten_alle = r.pop("angeboten", [])
        angeboten = liste(angeboten_alle, True)
        if z != "✅":
            probleme += 1
        if c["url"] != sd["dienste"][k["dienst"]]["url"] and r["ok"]:
            r["meldung"] = ("Ausweich-Adresse " + c["url"] + "; " + r["meldung"]).rstrip("; ")
        zeilen.append(f"| Schutzgebiete ({k['dienst'].upper()}) | {k['name']} | {z} | {r['meldung'] or 'in Ordnung'}"
                      + (f"<br>Angeboten: {angeboten}" if z != "✅" and angeboten else "") + " |")
        if r["ok"] and c.get("info"):
            zeilen.append(gebiet_zeile(f"Schutzgebiete ({k['dienst'].upper()})", k["name"], dict(r, info=erg["dienste"][k["dienst"]]["info"]), cfg, rahmen["DE"],
                                    c.get("test"), formate.get(k["dienst"], ()), liste(angeboten_alle, True)))
        print(f"schutz {k['id']}: {z} {r['meldung']}", flush=True)
    for d, c in sd["dienste"].items():   # wie die App: alle Kategorien eines Dienstes in einer Kachel
        ks = [erg["kategorien"][k["id"]]["layers"] for k in sd["kategorien"] if k["dienst"] == d and erg["kategorien"][k["id"]]["ok"]]
        if len(ks) > 1:
            zeilen.append(f"| Schutzgebiete ({d.upper()}) | wie die App: {len(ks)} Ebenen in einer Kachel | 🔎 | "
                          + wie_app(dict(c, url=urls[d]), ks, c.get("test") or [51.16, 10.45]) + " |")
        if ks:   # Klick wie die App: Freigabe für den Browser und Feldnamen am Testpunkt
            zeilen.append(f"| Schutzgebiete ({d.upper()}) | Klick wie die App | 🔎 | "
                          + klick(urls[d], ",".join(ks), erg["dienste"][d]["info"], c.get("version"), c.get("test") or [51.16, 10.45]) + " |")
    for d, c in sd["dienste"].items():   # weitere Dienste nur auflisten (z. B. getrennte Ebenen je Szenario gesucht)
        for u in c.get("kandidaten", []):
            try:
                namen = ", ".join(f"{n} ({t})" for n, t in capabilities(dict(c, url=u))[0].items())
            except Exception as e:
                namen = f"nicht lesbar ({e})"
            zeilen.append(f"| Kandidat ({d.upper()}) | `{u}` | 🔎 | Angeboten: {namen} |")
        if c.get("katalog"):   # weitere Dienste des Anbieters aus dem GDI-DE-Katalog
            try:
                kand = katalog_kandidaten(c["katalog"], c.get("quelle", d).split("(")[0].strip(), n=8)
                namen = "; ".join(f"`{u}` ({t})" for u, t in kand) or "kein Treffer"
            except Exception as e:
                namen = f"Katalog nicht erreichbar ({e})"
            zeilen.append(f"| Katalog ({d.upper()}) | {c['katalog']} | 🔎 | {namen} |")
    return erg, zeilen, probleme


def wie_app(c, layers, ll):
    """Kachel so anfragen wie die App (Leaflet, Zoomstufe 11, alle Ebenen zusammen), in Varianten; Antwort je Variante.
    Leere Kacheln sind wenige hundert Byte groß, am Testpunkt liegen Gebiete."""
    x = math.radians(ll[1]) * R
    y = math.log(math.tan(math.pi / 4 + math.radians(ll[0]) / 2)) * R
    g = 2 * math.pi * R / 2 ** 10   # 512-px-Kachel der Zoomstufe 11 wie in der App (kern/karte.js)
    x0, y0 = math.floor(x / g) * g, math.floor(y / g) * g
    seite = {"Referer": "https://maha9509.github.io/plan-einpassen/", "Origin": "https://maha9509.github.io"}
    out = []
    for name, ebenen, stile, kopf in [("zusammen", ",".join(layers), "", None), ("zusammen, styles je Ebene", ",".join(layers), "," * (len(layers) - 1), None),
                                      ("zusammen, von GitHub Pages", ",".join(layers), "", seite), ("eine Ebene, von GitHub Pages", layers[0], "", seite)]:
        p = {"service": "WMS", "request": "GetMap", "layers": ebenen, "styles": stile, "format": "image/png", "transparent": "true",
             "version": c.get("version", "1.3.0"), "width": 512, "height": 512, "crs": "EPSG:3857", "bbox": f"{x0},{y0},{x0 + g},{y0 + g}"}
        try:
            st, ct, body = hole(mit_parametern(c["url"], p), versuche=2, kopf=kopf)
            out.append(f"{name}: {ct}, {len(body)} Byte" + ("" if ct.startswith("image/") else " – " + fehlertext(body)[:200]))
        except Exception as e:
            out.append(f"{name}: {e}")
    out.append(koepfe(mit_parametern(c["url"], p), seite))
    return "<br>".join(out)


def koepfe(url, kopf):
    """Antwort-Köpfe und Zertifikat, die Browser strenger auslegen als die Action (z. B. Safari): CORP, CORS, Laufzeit."""
    import http.client, ssl
    u = urllib.parse.urlsplit(url)
    try:
        con = http.client.HTTPSConnection(u.netloc, timeout=40, context=ssl.create_default_context())
        con.request("GET", u.path + "?" + u.query, headers={"User-Agent": "Mozilla/5.0", **kopf})
        r = con.getresponse(); r.read()
        cert = con.sock.getpeercert() if con.sock else {}
        k = "; ".join(f"{h}: {r.getheader(h)}" for h in ("Cross-Origin-Resource-Policy", "Access-Control-Allow-Origin", "Cross-Origin-Embedder-Policy",
                                                       "Content-Security-Policy", "X-Content-Type-Options", "Content-Type") if r.getheader(h))
        von, bis = (ssl.cert_time_to_seconds(cert[x]) for x in ("notBefore", "notAfter")) if cert else (0, 0)
        aussteller = dict(x[0] for x in cert.get("issuer", ())).get("organizationName", "?") if cert else "?"
        return f"Köpfe: {k or '–'}<br>Zertifikat: {aussteller}, Laufzeit {round((bis - von) / 86400)} Tage (Safari: höchstens 398)"
    except Exception as e:
        return f"Köpfe und Zertifikat nicht lesbar ({e})"


DOWNLOADS = {}   # Land -> {Download-Adresse (ATOM, WFS, Datei): Titel}, nur für den Bericht


def katalog_kandidaten(wort, land, n=5):
    """WMS-Adressen aus dem GDI-DE-Katalog, deren Metadaten ein Suchwort (Text oder Liste, z. B. auch „Trinkwasserschutzgebiete“)
    und das Land nennen (land leer: bundesweit); zuerst nur Dienst-Einträge (Type = service), damit Datensätze ohne Adresse die Trefferliste nicht füllen."""
    out, DOWNLOADS[land] = [], {}   # Downloads nur zu dieser Suche
    for w in ([wort] if isinstance(wort, str) else wort):
        for nur_dienste in (True, False):
            q = f"AnyText LIKE '%{w}%'" + (f" AND AnyText LIKE '%{land}%'" if land else "") + (" AND Type = 'service'" if nur_dienste else "")
            try:
                _katalog_lesen(q, land, out)
            except Exception:
                if not nur_dienste:
                    raise
            if out:
                break
    return out[:n]


def _katalog_lesen(q, land, out):
    p = {"service": "CSW", "version": "2.0.2", "request": "GetRecords", "typeNames": "gmd:MD_Metadata", "resultType": "results",
         "elementSetName": "full", "outputSchema": "http://www.isotc211.org/2005/gmd", "constraintLanguage": "CQL_TEXT",
         "constraint_language_version": "1.1.0", "constraint": q, "maxRecords": 50}
    _, _, body = hole(CSW + "?" + urllib.parse.urlencode(p), versuche=2)
    for rec in ET.fromstring(body).iter():
        if rec.tag.split("}")[-1] != "MD_Metadata":
            continue
        titel = next((" ".join((e.text or "").split()) for e in rec.iter() if e.tag.split("}")[-1] == "CharacterString" and e.text), "")
        if land == "Sachsen" and re.search(r"Sachsen-Anhalt|Niedersachsen", titel):   # „Sachsen“ steckt in beiden
            continue
        for e in rec.iter():
            u = (e.text or "").strip()
            if e.tag.split("}")[-1] == "URL" and re.search(r"atom|service=wfs|/wfs|\.gpkg|\.zip", u, re.I):
                DOWNLOADS.setdefault(land, {}).setdefault(u, titel[:80])   # für die Idee „Daten als Kacheln ins Repo“
            if e.tag.split("}")[-1] == "URL" and re.search(r"service=wms|wmsserver|/wms", u, re.I):
                basis = re.sub(r"[?&](request|service|version)=[^&]*", "", u, flags=re.I).rstrip("?&")
                if basis not in [b for b, _ in out]:
                    out.append((basis, titel[:80]))


def zonen_ebenen(vorhanden):
    """Wasserschutzzonen: die Sammelebene, unter der alle Zonen-Ebenen hängen, sonst alle Zonen-Ebenen zusammen.
    Zonen-Ebene = „Zone“ im Namen oder Titel und „Wasserschutz“, „Trinkwasser“, „Heilquell“ oder „WSG“ darin oder darüber."""
    wsg = re.compile(r"wasserschutz|trinkwasser|heilquell|wsg", re.I)
    zonen = [n for n, t in vorhanden.items() if re.search(r"zone", n + " " + t, re.I)
             and wsg.search(n + " " + t + " " + BAUM.get(n, (None, ""))[1])]
    eltern = {BAUM.get(n, (None, ""))[0] for n in vorhanden}
    blaetter = [n for n in zonen if n not in eltern]
    if not blaetter:
        return None
    oben = {BAUM.get(n, (None, ""))[0] for n in blaetter}
    if len(oben) == 1 and None not in oben:
        return oben.pop()
    return ",".join(sorted(blaetter)[:8])


def pruefe_schutz_laender(sl, laender):
    """Je Land und Art: Dienst prüfen (Ebene notfalls über Suchwörter) oder Kandidaten aus dem Katalog suchen."""
    erg, zeilen, probleme, offen = {"_bund": {}}, [], 0, []
    rahmen = land_rahmen()
    for art, cfg in sl.get("bund", {}).items():   # bundesweiter Ersatz für Länder ohne eigenen Dienst
        a = sl["arten"][art]
        r = pruefe(dict(cfg, suche=cfg.get("suche") or a["suche"], waehle=zonen_ebenen if a.get("zonen") else None, mit_info=True), [51.16, 10.45])
        erg["_bund"][art] = r
        z = zeichen(r)
        angeboten = liste(r.pop("angeboten", []), z != "✅")
        probleme += z != "✅"
        k_text = "<br>" + klick(r.get("url") or cfg["url"], r["layers"], r.get("info"), cfg.get("version"), [51.16, 10.45], crs=cfg.get("crs")) if r["ok"] else ""
        zeilen.append(f"| Bund (BfG) | {a['name']} | {z} | {r['meldung'] or 'in Ordnung, Ebene ' + r['layers']}{k_text}<br>Angeboten: {angeboten or '–'} |")
        if r["ok"]:
            zeilen.append(gebiet_zeile("Bund (BfG)", a["name"], r, cfg, rahmen["DE"]))
        print(f"bund {art}: {z} {r['layers']} {r['meldung']}", flush=True)
    for k, arten in sl["laender"].items():
        land = laender.get(k, {})
        for art, cfg in arten.items():
            a = sl["arten"][art]
            if not cfg:
                try:
                    kand = katalog_kandidaten(a["katalog"], land.get("name", k))
                    offen.append(f"- **{land.get('name', k)}**, {a['name']}: " +
                                 ("; ".join(f"`{u}` ({t})" for u, t in kand) if kand else "kein Treffer"))
                    offen += [f"  - Download: `{u}` ({t})" for u, t in list(DOWNLOADS.get(land.get("name", k), {}).items())[:3]]
                    for u, _ in kand[:3]:   # die ersten Kandidaten wie einen eingetragenen Dienst prüfen, damit das Eintragen ohne Raten geht
                        r = pruefe(dict(url=u, layers="", version="1.3.0", suche=a["suche"], waehle=zonen_ebenen if a.get("zonen") else None,
                                        mit_info=True, fremde=[v.get("name", kk) for kk, v in laender.items() if kk != k]), land.get("test") or [51.16, 10.45])
                        offen.append(f"  - `{u}`: " + (f"✅ Ebene `{r['layers']}`" + (f" ({r['meldung']})" if r["meldung"] else "")
                                                      + f", Klick-Format {r.get('info') or '–'}" if r["ok"] else f"❌ {r['meldung'][:200]}"))
                except Exception as e:
                    offen.append(f"- **{land.get('name', k)}**, {a['name']}: Katalog nicht erreichbar ({e})")
                continue
            c = dict(cfg, suche=a["suche"], waehle=zonen_ebenen if a.get("zonen") else None, mit_info=True,
                     fremde=[v.get("name", kk) for kk, v in laender.items() if kk != k])
            r = pruefe(c, land.get("test") or [51.16, 10.45])
            erg.setdefault(k, {})[art] = r
            z = zeichen(r)
            angeboten = liste(r.pop("angeboten", []), z != "✅" or cfg.get("nur_bericht"))
            if z != "✅":
                probleme += 1
            k_text = "<br>" + klick(r.get("url") or cfg["url"], r["layers"], r.get("info"), cfg.get("version"), land.get("test") or [51.16, 10.45], crs=cfg.get("crs")) if r["ok"] else ""
            zeilen.append(f"| {land.get('name', k)} | {a['name']} | {z} | {r['meldung'] or 'in Ordnung, Ebene ' + r['layers']}{k_text}"
                          + (f"<br>Angeboten: {angeboten}" if angeboten else "") + " |")
            if r["ok"] and r.get("info") and k in rahmen:
                zeilen.append(gebiet_zeile(land.get("name", k), a["name"], r, cfg, rahmen[k]))
            print(f"{k} {art}: {z} {r['layers']} {r['meldung']}", flush=True)
    print("\n".join(offen), flush=True)
    return erg, zeilen, probleme, offen
