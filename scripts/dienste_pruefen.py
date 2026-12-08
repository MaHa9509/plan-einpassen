#!/usr/bin/env python3
"""Kartendienste der Länder und die bundesweiten Schutzgebiete (BfN, BfG, BGR) prüfen (für die GitHub Action „Kartendienste prüfen“).

Liest dienste/laender.js (und dienste/schutzgebiete.js), prüft für jedes Land den Luftbild- (dop) und den Flurstücksdienst (alkis):
  1. GetCapabilities abrufbar? Sind die eingetragenen Ebenen noch vorhanden?
  2. Fehlt eine Ebene, wird Ersatz gesucht: mit Jahreszahl die neueste gleich aufgebaute Ebene
     (dop10_2025_HB → dop10_2026_HB), sonst eine umbenannte (sn_dop_020 → sn_dop_020_rgb).
     Kaputte Capabilities: andere WMS-Version versuchen, notfalls nur GetMap prüfen.
  3. GetMap an der Landeshauptstadt liefert ein Bild? Sonst Varianten (ohne Stil, JPEG, andere
     WMS-Version) versuchen und die funktionierende in status.json eintragen.
  4. Schutzgebiete und Restriktionen (BfN, BfG, BGR): je Kategorie wie oben; fehlt eine Ebene, wird sie über die
     Suchwörter („suche“) in Name oder Titel gesucht. Dazu je Dienst das Format für die Klick-Abfrage (GetFeatureInfo).
Ergebnis: dienste/status.json (vom Tool gelesen) und ein Bericht in Markdown (für das GitHub-Issue).
status.json wird nur neu geschrieben, wenn sich am Ergebnis etwas geändert hat.

Nur Python-Standardbibliothek.
Aufruf: python3 dienste_pruefen.py dienste/laender.js dienste/status.json bericht.md [dienste/schutzgebiete.js [dienste/schutz_laender.js]]
Ausgabe auf stdout am Ende: PROBLEME=<Anzahl>
"""
import json, math, re, sys, time, datetime, urllib.request, urllib.parse
import xml.etree.ElementTree as ET

UA = "plan-einpassen-dienstpruefung/1.0 (GitHub Action)"
TIMEOUT = 40


INFO_FORMATE = ["application/json", "application/geo+json", "application/vnd.ogc.gml", "text/xml", "text/plain"]


def lade_konfig(pfad, name="LAENDER_DIENSTE"):
    t = open(pfad, encoding="utf-8").read()
    a = t.index("{", t.index(name))
    e = t.rindex("}")
    return json.loads(t[a:e + 1])


def hole(url, versuche=3):
    letzter = None
    for i in range(versuche):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
                return r.status, r.headers.get("Content-Type", ""), r.read()
        except Exception as e:      # Netzfehler, HTTP-Fehler, Zeitüberschreitung
            letzter = e
            time.sleep(3 * (i + 1))
    raise letzter


def mit_parametern(url, params):
    return url + ("&" if "?" in url else "?") + urllib.parse.urlencode(params)


BAUM = {}   # zuletzt gelesene Capabilities: Ebene → (benannte Elternebene, Titel aller Elternebenen); für schutz_pruefen.zonen_ebenen


def ebenen_namen(xml_bytes):
    """Ebenen als {Name: Titel} und die Formate der Klick-Abfrage (GetFeatureInfo); füllt BAUM."""
    root = ET.fromstring(xml_bytes)
    namen, info = {}, []
    BAUM.clear()

    def gehe(el, eltern, pfad):
        kinder = {k.tag.split("}")[-1]: (k.text or "").strip() for k in el}
        name, titel = kinder.get("Name"), kinder.get("Title", "")
        if name:
            namen[name] = titel
            BAUM[name] = (eltern, pfad)
        for k in el:
            if k.tag.split("}")[-1] == "Layer":
                gehe(k, name or eltern, pfad + " / " + titel)
    for el in root.iter():
        tag = el.tag.split("}")[-1]
        if tag == "Capability":
            for k in el:
                if k.tag.split("}")[-1] == "Layer":
                    gehe(k, None, "")
        elif tag == "GetFeatureInfo":
            info += [(k.text or "").strip() for k in el if k.tag.split("}")[-1] == "Format"]
    return namen, info


def per_suchwort(woerter, vorhanden):
    """Ebene, deren Name oder Titel ein Suchwort enthält; das erste Wort mit Treffer zählt, bei mehreren der kürzeste Name."""
    for w in [x.lower() for x in (woerter or []) if x]:
        kand = [n for n, t in vorhanden.items() if w in n.lower() or w in t.lower()]
        if kand:
            return min(kand, key=lambda n: (len(n), n))
    return None


def ersatz(name, vorhanden):
    """Neueste Ebene mit gleichem Aufbau, aber anderer (höherer) Jahreszahl."""
    m = list(re.finditer(r"(19|20)\d{2}", name))
    if not m:
        return None
    best = None
    for jm in m:
        muster = re.compile("^" + re.escape(name[:jm.start()]) + r"((?:19|20)\d{2})" + re.escape(name[jm.end():]) + "$")
        for v in vorhanden:
            t = muster.match(v)
            if t and int(t.group(1)) > int(jm.group(0)) and (best is None or int(t.group(1)) > best[0]):
                best = (int(t.group(1)), v)
    return best[1] if best else None


def aehnlich(name, vorhanden):
    """Umbenannte Ebene ohne Jahreszahl: Namen, die mit dem alten beginnen (sn_dop_020 → sn_dop_020_rgb)
    oder mit denen der alte beginnt. Infrarot-Ebenen (cir/nir/ir) werden nicht genommen, bei mehreren der kürzeste."""
    n = name.lower()
    kand = [v for v in vorhanden if v.lower() != n and (v.lower().startswith(n) or n.startswith(v.lower()))
            and not re.search(r"(^|[_\-])(c?ir|nir|cir)([_\-]|$)", v.lower()) and len(v) >= 4]
    if not kand:
        return None
    kand.sort(key=lambda v: (0 if "rgb" in v.lower() else 1, len(v), v))
    return kand[0]


def fehlertext(body):
    """Text einer WMS-ServiceException ohne XML-Hülle."""
    t = body[:2000].decode("utf-8", "replace")
    m = re.findall(r"<(?:\w+:)?ServiceException[^>]*>(.*?)</(?:\w+:)?ServiceException>", t, re.S)
    if m:
        return " | ".join(" ".join(x.split()) for x in m)[:400]
    return " ".join(re.sub(r"<[^>]+>", " ", t).split())[:400]


def getmap_url(cfg, layers, ll):
    v = cfg.get("version", "1.1.1")
    R = 6378137.0
    x = math.radians(ll[1]) * R
    y = math.log(math.tan(math.pi / 4 + math.radians(ll[0]) / 2)) * R
    r = 200
    p = {"SERVICE": "WMS", "REQUEST": "GetMap", "VERSION": v, "LAYERS": layers, "STYLES": cfg.get("styles", ""),
         "FORMAT": cfg.get("format", "image/png"), "WIDTH": 256, "HEIGHT": 256,
         ("CRS" if v >= "1.3" else "SRS"): "EPSG:3857", "BBOX": f"{x - r},{y - r},{x + r},{y + r}"}
    return mit_parametern(cfg["url"], p)


CAPS = {}   # je Adresse nur einmal lesen (mehrere Kategorien teilen sich einen Dienst)
def capabilities(cfg):
    """Ebenen und Koordinatensysteme; bei kaputtem, abgeschnittenem oder leerem XML erneut bzw. die andere WMS-Version versuchen."""
    k = (cfg["url"], cfg.get("version", "1.1.1"))
    CAPS[k] = CAPS.get(k) or _capabilities(cfg, k[1])
    return CAPS[k]


def _capabilities(cfg, v):
    letzter = None
    for version in [v] + [x for x in ("1.3.0", "1.1.1") if x != v]:
        for _ in range(2):
            try:
                st, ct, body = hole(mit_parametern(cfg["url"], {"SERVICE": "WMS", "REQUEST": "GetCapabilities", "VERSION": version}))
                namen, info = ebenen_namen(body)
                if not namen:   # leere Ebenenliste ist ein Lesefehler, kein Wegfall aller Ebenen
                    raise ValueError("keine Ebenen in den Capabilities")
                txt = body.decode("utf-8", "replace")
                return namen, ("EPSG:3857" in txt or "EPSG:900913" in txt), info
            except Exception as e:
                letzter = e
                time.sleep(5)
    raise letzter


def getmap_varianten(cfg):
    """Zuerst wie eingetragen (PNG, wie es der Modus „alle Bundesländer“ lädt), dann Ausweich-Varianten."""
    v = cfg.get("version", "1.1.1"); st = cfg.get("styles", ""); fm = cfg.get("format", "image/png")
    gesehen, out = set(), []
    for var in [(v, st, "image/png"), (v, st, fm), (v, "", "image/png"), (v, "", fm),
                ("1.1.1" if v >= "1.3" else "1.3.0", "", "image/png"), ("1.1.1" if v >= "1.3" else "1.3.0", "", "image/jpeg")]:
        if var not in gesehen:
            gesehen.add(var); out.append(var)
    return out


def pruefe(cfg, ll):
    erg = {"ok": False, "layers": cfg["layers"], "meldung": ""}
    hinweise = []
    try:
        vorhanden, hat3857, info = capabilities(cfg)
        erg["angeboten"] = ", ".join(f"{n} ({t})" for n, t in list(vorhanden.items())[:30])   # nur für den Bericht
        if cfg.get("mit_info"):
            erg["info"] = next((f for f in INFO_FORMATE if f in info), None)
    except Exception as e:
        vorhanden, hat3857 = None, True
        hinweise.append(f"GetCapabilities fehlerhaft ({e})")
    neu, fehlt, ersetzt = [], [], []
    namen = [n.strip() for n in cfg["layers"].split(",") if n.strip()]
    if not namen:   # Ebene nicht eingetragen: über die Suchwörter finden
        e = ((cfg.get("waehle") and cfg["waehle"](vorhanden)) or per_suchwort(cfg.get("suche"), vorhanden)) if vorhanden else None
        if not e:
            erg["meldung"] = ("Keine Ebene zu „" + "“, „".join(cfg.get("suche") or []) + "“. Angeboten werden: " +
                              (", ".join(f"{n} ({t})" for n, t in sorted(vorhanden.items())[:40]) if vorhanden else "–"))
            return erg
        neu.extend(e.split(","))
    for name in namen:
        if vorhanden is None or name in vorhanden:
            neu.append(name)
            continue
        e = ersatz(name, vorhanden) or per_suchwort(cfg.get("suche"), vorhanden) or aehnlich(name, vorhanden)   # Suchwörter vor Ähnlichkeit: sonst würde eine Sammelebene gewählt
        if e:
            neu.append(e); ersetzt.append(f"{name} → {e}")
        else:
            fehlt.append(name)
    if fehlt:
        erg["meldung"] = ("Ebene(n) nicht mehr vorhanden: " + ", ".join(fehlt) +
                          ". Angeboten werden: " + ", ".join(sorted(vorhanden)[:40]))
        return erg
    if not hat3857:
        hinweise.append("Dienst nennt EPSG:3857 nicht in den Capabilities")
    erg["layers"] = ",".join(neu)
    fehler = []
    for version, styles, fmt in getmap_varianten(cfg):
        c = dict(cfg, version=version, styles=styles, format=fmt)
        try:
            st, ct, body = hole(getmap_url(c, erg["layers"], ll), versuche=2)
        except Exception as e:
            fehler.append(f"{version}/{fmt}/Stil „{styles}“: {e}")
            continue
        if ct.startswith("image/") and len(body) >= 100:
            erg["ok"] = True
            if version != cfg.get("version", "1.1.1"):
                erg["version"] = version
            if styles != cfg.get("styles", ""):
                erg["styles"] = styles
            if fmt != "image/png":
                erg["format"] = fmt          # PNG geht nicht: Tool nimmt dieses Format auch im Modus „alle Bundesländer“
            break
        fehler.append(f"{version}/{fmt}/Stil „{styles}“: {fehlertext(body)}")
    if not erg["ok"]:
        erg["meldung"] = "; ".join(hinweise + ["GetMap liefert kein Bild – " + " || ".join(fehler)])[:1500]
        return erg
    if ersetzt:
        hinweise.insert(0, "Neuere/umbenannte Ebene verwendet: " + "; ".join(ersetzt))
    anders = [f"{k}={erg[k] or '(leer)'}" for k in ("version", "styles", "format") if k in erg]
    if anders:
        hinweise.append("Funktioniert mit " + ", ".join(anders))
    erg["meldung"] = "; ".join(hinweise)
    return erg


def main():
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    konf, statuspfad, berichtpfad = sys.argv[1:4]
    laender = lade_konfig(konf)
    ergebnis, zeilen, probleme = {}, [], 0
    for k, c in laender.items():
        ergebnis[k] = {}
        for art, titel in (("dop", "Luftbild"), ("alkis", "Flurstücke")):
            cfg = c.get(art)
            if not cfg:
                continue
            r = pruefe(cfg, c.get("test") or [51.16, 10.45])
            ergebnis[k][art] = r
            zeichen = "✅" if r["ok"] and not r["meldung"] else ("🔁" if r["ok"] else "❌")
            if zeichen != "✅":
                probleme += 1
            zeilen.append(f"| {c['name']} | {titel} | {zeichen} | {r['meldung'] or 'in Ordnung'} |")
            print(f"{k} {art}: {zeichen} {r['meldung']}", flush=True)

    schutz, offen = None, []
    if len(sys.argv) > 4:   # Schutzgebiete: scripts/schutz_pruefen.py
        from schutz_pruefen import pruefe_schutz, pruefe_schutz_laender
        schutz, z, p = pruefe_schutz(lade_konfig(sys.argv[4], "SCHUTZ_DIENST"))
        zeilen += z; probleme += p
        if len(sys.argv) > 5:
            schutz["laender"], z, p, offen = pruefe_schutz_laender(lade_konfig(sys.argv[5], "SCHUTZ_LAENDER"), laender)
            zeilen += z; probleme += p

    jetzt = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    alt = None
    try:
        alt = json.load(open(statuspfad, encoding="utf-8"))
    except Exception:
        pass
    if not alt or alt.get("laender") != ergebnis or alt.get("schutz") != schutz:
        neu = {"geprueft": jetzt, "laender": ergebnis}
        if schutz:
            neu["schutz"] = schutz
        with open(statuspfad, "w", encoding="utf-8") as f:
            json.dump(neu, f, ensure_ascii=False, indent=1)
        print("status.json aktualisiert.")
    else:
        print("Ergebnis unverändert, status.json bleibt.")

    with open(berichtpfad, "w", encoding="utf-8") as f:
        f.write(f"Prüfung der Kartendienste vom {jetzt}.\n\n"
                "✅ in Ordnung · 🔁 läuft mit automatischer Anpassung (Ebene, Version, Stil oder Format; bitte in `dienste/laender.js` nachtragen) · ❌ gestört\n\n"
                "| Land | Dienst | Status | Meldung |\n|---|---|---|---|\n" + "\n".join(zeilen) + "\n\n"
                "Gestörte Dienste überspringt das Tool und zeigt dort das Esri-Luftbild. "
                "Gestörte Schutzgebiets-Kategorien lassen sich im Modus Karten nicht einschalten. Dauerhafte Änderungen bitte in "
                "`dienste/laender.js`, `dienste/schutzgebiete.js` bzw. `dienste/schutz_laender.js` eintragen.\n" +
                ("\n### Schutzgebiete der Länder ohne Dienst\n\nKandidaten aus dem GDI-DE-Geodatenkatalog (ungeprüft, zum Eintragen in "
                 "`dienste/schutz_laender.js`):\n\n" + "\n".join(offen) + "\n" if offen else ""))
    print(f"PROBLEME={probleme}")


if __name__ == "__main__":
    main()
