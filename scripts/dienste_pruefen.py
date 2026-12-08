#!/usr/bin/env python3
"""Kartendienste der Länder prüfen (für die GitHub Action „Kartendienste prüfen“).

Liest dienste/laender.js, prüft für jedes Land den Luftbild- (dop) und den Flurstücksdienst (alkis):
  1. GetCapabilities abrufbar? Sind die eingetragenen Ebenen noch vorhanden?
  2. Fehlt eine Ebene mit Jahreszahl im Namen (z. B. dop10_2025_HB), wird die neueste gleich
     aufgebaute Ebene gesucht (dop10_2026_HB) und als Ersatz eingetragen.
  3. GetMap an der Landeshauptstadt liefert ein Bild?
Ergebnis: dienste/status.json (vom Tool gelesen) und ein Bericht in Markdown (für das GitHub-Issue).
status.json wird nur neu geschrieben, wenn sich am Ergebnis etwas geändert hat.

Nur Python-Standardbibliothek.
Aufruf: python3 dienste_pruefen.py dienste/laender.js dienste/status.json bericht.md
Ausgabe auf stdout am Ende: PROBLEME=<Anzahl>
"""
import json, math, re, sys, time, datetime, urllib.request, urllib.parse
import xml.etree.ElementTree as ET

UA = "plan-einpassen-dienstpruefung/1.0 (GitHub Action)"
TIMEOUT = 40


def lade_konfig(pfad):
    t = open(pfad, encoding="utf-8").read()
    a = t.index("{", t.index("LAENDER_DIENSTE"))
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


def ebenen_namen(xml_bytes):
    root = ET.fromstring(xml_bytes)
    namen = set()
    for el in root.iter():
        if el.tag.split("}")[-1] == "Layer":
            for kind in el:
                if kind.tag.split("}")[-1] == "Name" and kind.text:
                    namen.add(kind.text.strip())
    return namen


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


def pruefe(cfg, ll):
    erg = {"ok": False, "layers": cfg["layers"], "meldung": ""}
    v = cfg.get("version", "1.1.1")
    try:
        st, ct, body = hole(mit_parametern(cfg["url"], {"SERVICE": "WMS", "REQUEST": "GetCapabilities", "VERSION": v}))
        vorhanden = ebenen_namen(body)
    except Exception as e:
        erg["meldung"] = f"GetCapabilities nicht abrufbar: {e}"
        return erg
    neu, fehlt, ersetzt = [], [], []
    for name in [n.strip() for n in cfg["layers"].split(",") if n.strip()]:
        if name in vorhanden:
            neu.append(name)
            continue
        e = ersatz(name, vorhanden)
        if e:
            neu.append(e); ersetzt.append(f"{name} → {e}")
        else:
            fehlt.append(name)
    if fehlt:
        erg["meldung"] = "Ebene(n) nicht mehr vorhanden: " + ", ".join(fehlt)
        return erg
    erg["layers"] = ",".join(neu)
    try:
        st, ct, body = hole(getmap_url(cfg, erg["layers"], ll))
        if not ct.startswith("image/") or len(body) < 100:
            erg["meldung"] = "GetMap liefert kein Bild: " + body[:200].decode("utf-8", "replace").replace("\n", " ")
            return erg
    except Exception as e:
        erg["meldung"] = f"GetMap fehlgeschlagen: {e}"
        return erg
    erg["ok"] = True
    if ersetzt:
        erg["meldung"] = "Neuere Ebene verwendet: " + "; ".join(ersetzt)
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

    jetzt = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    alt = None
    try:
        alt = json.load(open(statuspfad, encoding="utf-8"))
    except Exception:
        pass
    if not alt or alt.get("laender") != ergebnis:
        with open(statuspfad, "w", encoding="utf-8") as f:
            json.dump({"geprueft": jetzt, "laender": ergebnis}, f, ensure_ascii=False, indent=1)
        print("status.json aktualisiert.")
    else:
        print("Ergebnis unverändert, status.json bleibt.")

    with open(berichtpfad, "w", encoding="utf-8") as f:
        f.write(f"Prüfung der Kartendienste vom {jetzt}.\n\n"
                "✅ in Ordnung · 🔁 neuere Ebene wird automatisch verwendet (bitte in `dienste/laender.js` nachtragen) · ❌ gestört\n\n"
                "| Land | Dienst | Status | Meldung |\n|---|---|---|---|\n" + "\n".join(zeilen) + "\n\n"
                "Gestörte Dienste überspringt das Tool und zeigt dort das Esri-Luftbild. "
                "Dauerhafte Änderungen bitte in `dienste/laender.js` eintragen.\n")
    print(f"PROBLEME={probleme}")


if __name__ == "__main__":
    main()
