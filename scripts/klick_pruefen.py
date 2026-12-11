"""Klick-Abfrage der Schutzgebiete wie die App (für die Action „Kartendienste prüfen“, aufgerufen aus schutz_pruefen.py).

Stellt am Prüfpunkt die GetFeatureInfo-Abfrage mit Herkunft GitHub Pages und meldet, ob der Dienst die Antwort an den
Browser freigibt (Access-Control-Allow-Origin) und welche Felder „Alle Angaben“ zeigen würde. Adresse und Aufbereitung
kommen aus lib/schutz.js (über node), damit Bericht und App gleich rechnen.
"""
import re, json, math, os, subprocess, urllib.request
R = 6378137.0
LIB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib", "schutz.js")
HERKUNFT = "https://maha9509.github.io"
JS = """const S=require(process.argv[1]); let t="";process.stdin.on("data",d=>t+=d).on("end",()=>{const a=JSON.parse(t);
console.log(JSON.stringify(a.text===undefined?S.schutzInfoUrl(...a.url):S.schutzInfoLesen(a.text).map(f=>S.schutzFelder(f).map(z=>[z[0],z[1]]))));});"""


def node(eingabe):
    r = subprocess.run(["node", "-e", JS, LIB], input=json.dumps(eingabe), capture_output=True, text=True, timeout=30)
    if r.returncode:
        raise RuntimeError(r.stderr.strip()[:200])
    return json.loads(r.stdout)


def klick(url, layers, info, version, ll, zoom=14, werte=False, crs=None):
    """Bericht-Text: „Klick-Angaben im Browser: ja/nein“ und die Feldnamen am Prüfpunkt (mit werte=True: Feld = Wert)."""
    if not info:
        return "Klick-Angaben: Dienst bietet keine Klick-Abfrage an"
    x = math.radians(ll[1]) * R
    y = math.log(math.tan(math.pi / 4 + math.radians(ll[0]) / 2)) * R
    res = 2 * math.pi * R / (256 * 2 ** zoom)
    try:
        arg = ([url, layers, ll[1], ll[0], res / 111320, info, version or "1.3.0", crs] if crs == "EPSG:4326"   # wie modi/karten/schutz.js
               else [url, layers, x, y, res, info, version or "1.3.0"])
        adr = node({"url": arg})
        req = urllib.request.Request(adr, headers={"User-Agent": "Mozilla/5.0", "Origin": HERKUNFT, "Referer": HERKUNFT + "/plan-einpassen/"})
        with urllib.request.urlopen(req, timeout=40) as r:
            frei, text = r.headers.get("Access-Control-Allow-Origin"), r.read().decode("utf-8", "replace")
    except Exception as e:
        return f"Klick-Angaben: Abfrage nicht möglich ({str(e)[:120]})"
    if frei not in ("*", HERKUNFT):
        return "Klick-Angaben im Browser: nein (Dienst gibt sie nicht frei, die App öffnet dort kein Fenster)"
    try:
        gebiete = node({"text": text})
    except Exception as e:
        return f"Klick-Angaben im Browser: ja, Antwort nicht lesbar ({e})"
    if not gebiete:
        anfang = " ".join(re.sub(r"^\s*(<\?[^>]*\?>\s*)?<[^>]*>", "", text).split())[:300]   # ohne XML-Kopf und Wurzel-Element.replace("|", "/").replace("<", "&lt;")
        return "Klick-Angaben im Browser: ja; kein Gebiet am Prüfpunkt" + (f" (Antwort beginnt: <code>{anfang}</code>)" if werte else "")
    if werte:
        return f"Klick-Angaben im Browser: ja; {len(gebiete)} Gebiet(e), Felder: " + "; ".join(
            " · ".join(f"{n} = {str(w)[:60].replace('|', '/')}" for n, w in g) or "–" for g in gebiete[:3])
    return f"Klick-Angaben im Browser: ja; Felder: {', '.join(n for n, _ in gebiete[0]) or '–'}"
