#!/usr/bin/env python3
"""Automatische Prüfung für jeden Pull Request (GitHub Action „Prüfen“).

Prüft die Entwicklungsregeln aus docs/entscheidungen/technik.md:
  1. Dateigröße: eigene Dateien höchstens 300 Zeilen (Ausreißer mit Deckel in scripts/pruefen_deckel.json)
  2. Startgröße: alles, was index.html beim Öffnen lädt, gepackt höchstens 250 KB (oder Deckel)
  3. Syntax: alle eigenen Skripte und die Skriptblöcke in index.html (node --check)
  4. dienste/*.js enthält gültiges JSON, dienste/status.json ist gültiges JSON
  5. Kein ungenutzter Code: jede Funktion in eigenen Skripten wird irgendwo aufgerufen
  6. Versionsangabe: alle ?v= in index.html gleich der Version im Kopf; hochgezählt, wenn sich ein Teil der App
     geändert hat (nur mit --basis)
  7. Tests: node --test tests/*.test.js (wenn vorhanden)
Deckel dürfen nur sinken. Ein Deckel, der nicht mehr gebraucht wird, muss ausgetragen werden.

Nur Python-Standardbibliothek und Node.
Aufruf: python3 scripts/pruefen.py [--basis <git-ref>]
Zum Testen ohne Internet: PRUEFEN_OFFLINE=<ordner> lädt fremde Dateien aus <ordner>/<dateiname>.
"""
import gzip, json, os, re, subprocess, sys, tempfile, urllib.request

WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAX_ZEILEN = 300
MAX_START_KB = 250
ENDUNGEN = (".js", ".mjs", ".html", ".css", ".py")
# Reine Daten, fremder Code und Ordner der Actions zählen nicht
# Teile der App: Änderungen daran verlangen eine neue Version (?v= gegen den Browser-Zwischenspeicher)
APP_ORDNER = ("kern/", "modi/", "lib/", "css/")
AUSGENOMMEN = ("vendor/", "bahnkm/", "bahngleise/", "grenzen/", "node_modules/", ".git/", "dienste/laender.js")

fehler, hinweise = [], []


def pfad(p):
    return os.path.join(WURZEL, p)


def eigene_dateien():
    for ordner, unter, dateien in os.walk(WURZEL):
        rel = os.path.relpath(ordner, WURZEL).replace(os.sep, "/")
        rel = "" if rel == "." else rel + "/"
        unter[:] = [u for u in unter if not (rel + u + "/").startswith(AUSGENOMMEN)]
        for d in dateien:
            r = rel + d
            if d.endswith(ENDUNGEN) and not r.startswith(AUSGENOMMEN):
                yield r


def lade_deckel():
    try:
        return json.load(open(pfad("scripts/pruefen_deckel.json"), encoding="utf-8"))
    except FileNotFoundError:
        return {}


def pruefe_zeilen(deckel):
    zd = deckel.get("zeilen", {})
    for r in sorted(eigene_dateien()):
        n = sum(1 for _ in open(pfad(r), encoding="utf-8", errors="replace"))
        grenze = zd.get(r)
        if grenze is None and n > MAX_ZEILEN:
            fehler.append(f"Dateigröße: {r} hat {n} Zeilen (höchstens {MAX_ZEILEN}). Teile auslagern.")
        elif grenze is not None and n > grenze:
            fehler.append(f"Dateigröße: {r} hat {n} Zeilen, Deckel ist {grenze}. Der Deckel darf nicht steigen.")
        elif grenze is not None and n < grenze:
            hinweise.append(f"Dateigröße: {r} hat nur noch {n} Zeilen, Deckel in pruefen_deckel.json auf {n} senken.")
    for r in zd:
        if not os.path.exists(pfad(r)):
            fehler.append(f"Dateigröße: Deckel für {r} austragen (Datei gibt es nicht mehr).")
        elif sum(1 for _ in open(pfad(r), encoding="utf-8", errors="replace")) <= MAX_ZEILEN:
            fehler.append(f"Dateigröße: {r} ist unter {MAX_ZEILEN} Zeilen, Deckel austragen.")


def hole_fremd(url):
    off = os.environ.get("PRUEFEN_OFFLINE")
    if off:
        return open(os.path.join(off, url.rsplit("/", 1)[-1]), "rb").read()
    req = urllib.request.Request(url, headers={"User-Agent": "plan-einpassen-pruefung/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def pruefe_start(deckel):
    html = open(pfad("index.html"), encoding="utf-8").read()
    quellen = re.findall(r'<script[^>]*\bsrc="([^"]+)"', html)
    quellen += re.findall(r'<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"', html)
    summe = len(gzip.compress(html.encode("utf-8"), 9))
    teile = [("index.html", summe)]
    for q in quellen:
        try:
            daten = hole_fremd(q) if re.match(r"https?://", q) else open(pfad(q.split("?")[0]), "rb").read()
        except Exception as e:
            fehler.append(f"Startgröße: {q} nicht ladbar ({e}).")
            continue
        g = len(gzip.compress(daten, 9)); summe += g; teile.append((q.split("?")[0].rsplit("/", 1)[-1], g))
    kb = summe / 1024
    grenze = deckel.get("startgroesse_kb", MAX_START_KB)
    teile.sort(key=lambda t: -t[1])
    print(f"Startgröße: {kb:.0f} KB gepackt in {len(teile)} Dateien (größte: " +
          ", ".join(f"{n} {g / 1024:.0f}" for n, g in teile[:6]) + ")")
    if kb > grenze:
        fehler.append(f"Startgröße: {kb:.0f} KB gepackt, erlaubt {grenze} KB. Selten Gebrauchtes erst bei Bedarf laden.")
    elif grenze > MAX_START_KB and kb <= MAX_START_KB:
        fehler.append(f"Startgröße: {kb:.0f} KB liegt unter {MAX_START_KB} KB, Deckel startgroesse_kb austragen.")
    elif grenze > MAX_START_KB and kb < grenze - 10:
        hinweise.append(f"Startgröße: nur noch {kb:.0f} KB, Deckel startgroesse_kb auf {int(kb) + 1} senken.")


def inline_skripte(mit_zeile=False):
    """Skriptblöcke aus index.html; mit_zeile: (Zeile vor Blockbeginn, Code)."""
    html = open(pfad("index.html"), encoding="utf-8").read()
    bl = [(html.count("\n", 0, m.start(1)), m.group(1))
          for m in re.finditer(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, re.S)]
    return bl if mit_zeile else [c for _, c in bl]


def node_check(datei, name, versatz=0):
    r = subprocess.run(["node", "--check", datei], capture_output=True, text=True)
    if r.returncode:
        zeilen = r.stderr.strip().splitlines()
        ort = next((z.rsplit(":", 1)[-1] for z in zeilen if re.search(r":\d+$", z)), "?")
        art = next((z for z in zeilen if "Error" in z), zeilen[-1] if zeilen else "?")
        ort = str(int(ort) + versatz) if ort.isdigit() else ort
        fehler.append(f"Syntax: {name}, Zeile {ort}: {art}")


def pruefe_syntax():
    for r in eigene_dateien():
        if r.endswith((".js", ".mjs")):
            node_check(pfad(r), r)
    with tempfile.TemporaryDirectory() as tmp:
        for i, (versatz, code) in enumerate(inline_skripte(True)):
            p = os.path.join(tmp, f"index_{i}.js")
            open(p, "w", encoding="utf-8").write(code)
            node_check(p, "index.html", versatz)
    for r in eigene_dateien():
        if r.endswith(".py"):
            try:
                compile(open(pfad(r), encoding="utf-8").read(), r, "exec")
            except SyntaxError as e:
                fehler.append(f"Syntax: {r}: {e}")


def pruefe_dienste():
    for d in sorted(os.listdir(pfad("dienste"))):
        p = pfad("dienste/" + d)
        try:
            t = open(p, encoding="utf-8").read()
            if d.endswith(".js"):
                json.loads(t[t.index("{"):t.rindex("}") + 1])
            elif d.endswith(".json"):
                json.loads(t)
        except Exception as e:
            fehler.append(f"Dienste: dienste/{d} ist kein gültiges JSON ({e}).")


def pruefe_farben():
    """Farbwerte nur in css/farben.css; sonst var(--…) bzw. farbe("…") (docs/entscheidungen/design.md)."""
    hexwert = re.compile(r"(?<![\w$&])#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b(?![\w-])")
    for r in eigene_dateien():
        if r == "css/farben.css" or not (r == "index.html" or (r.startswith(APP_ORDNER) and r.endswith((".js", ".css")))):
            continue
        for i, z in enumerate(open(pfad(r), encoding="utf-8").read().split("\n"), 1):
            for m in hexwert.finditer(z):
                if not re.search(r"[$(]\(?[\"'`]$|querySelector\w*\([\"'`][^\"'`]*$|href=\"$", z[:m.start()]):
                    fehler.append(f"Farben: {r}:{i} {m.group(0)} – Farben nur in css/farben.css, sonst var(--…) bzw. farbe(\"…\").")


def pruefe_schrift():
    """Schriftgrößen nur in css/schrift.css; sonst var(--schrift…). Ausnahme: Druckblatt der Lärmmessung (feste Größe)."""
    groesse = re.compile(r"font(?:-size)?:\s*(?:\d00\s+)?\d+(?:\.\d+)?(?:px|rem|em|pt)")
    for r in eigene_dateien():
        if r == "css/schrift.css" or not (r == "index.html" or (r.startswith(APP_ORDNER) and r.endswith((".js", ".css")))):
            continue
        t = open(pfad(r), encoding="utf-8").read()
        for m in groesse.finditer(t):
            zeile = t[:m.start()].count("\n") + 1
            vor = t[max(t.rfind("}", 0, m.start()), t.rfind("\n", 0, m.start()) - 200, 0):m.start()]
            if r.endswith(".js") and re.search(r"\.font\s*=\s*[\"'`][^\"'`]*$", t[max(0, m.start() - 40):m.start()]):
                continue   # Canvas (Bild, Druck): feste Größe in px
            if re.search(r"#lmLegende|\.lmPt|\.lmDl|#lmBlatt", vor.split("{")[0] if "{" in vor else ""):
                continue
            fehler.append(f"Schrift: {r}:{zeile} {m.group(0)} – Schriftgrößen nur in css/schrift.css, sonst var(--schrift…).")


def pruefe_ungenutzt(deckel):
    html = open(pfad("index.html"), encoding="utf-8").read()
    skripte = [r for r in eigene_dateien() if r.endswith((".js", ".mjs")) and r.startswith(APP_ORDNER)]
    code = "\n".join(inline_skripte()) + "".join(open(pfad(r), encoding="utf-8").read() for r in skripte)
    namen = set(re.findall(r"\bfunction\s+([A-Za-z_$][\w$]*)\s*\(", code))
    namen |= set(re.findall(r"\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?"
                            r"(?:function\b|\([^)]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)", code))
    alles = html + "".join(open(pfad(r), encoding="utf-8").read() for r in eigene_dateien()
                           if r.endswith((".js", ".mjs")) and not r.startswith("tests/"))
    bekannt = set(deckel.get("ungenutzt", []))
    for n in sorted(namen):
        if len(re.findall(r"(?<![\w$.])" + re.escape(n) + r"(?![\w$])", alles)) < 2:
            if n not in bekannt:
                fehler.append(f"Ungenutzt: Funktion {n} wird nirgends aufgerufen. Entfernen oder benutzen.")
            bekannt.discard(n)
    for n in sorted(bekannt):
        fehler.append(f"Ungenutzt: {n} wird jetzt benutzt oder ist entfernt, aus pruefen_deckel.json austragen.")


def version(text):
    m = re.search(r"Version (\d{4}-\d{2}-\d{2} ?[a-z]*)", text)
    return m.group(1) if m else None


def pruefe_version(basis):
    neu = open(pfad("index.html"), encoding="utf-8").read()
    stellen = set(re.findall(r"Version (\d{4}-\d{2}-\d{2} ?[a-z]*)", neu))
    if len(stellen) != 1:
        fehler.append(f"Version: Die Versionsangaben in index.html stimmen nicht überein ({', '.join(sorted(stellen)) or 'keine'}).")
        return
    v = stellen.pop().replace(" ", "")
    falsch = sorted(set(x for x in re.findall(r"\?v=([\w-]+)", neu) if x != v))
    if falsch:
        fehler.append(f"Version: ?v= in index.html passt nicht zur Version {v}: {', '.join(falsch)}.")
    if not basis:
        return
    try:
        alt = subprocess.run(["git", "show", f"{basis}:index.html"], cwd=WURZEL, capture_output=True,
                             text=True, check=True).stdout
        geaendert = subprocess.run(["git", "diff", "--name-only", basis, "--", "index.html", *APP_ORDNER],
                                   cwd=WURZEL, capture_output=True, text=True, check=True).stdout.split()
        geaendert += subprocess.run(["git", "ls-files", "--others", "--exclude-standard", "--", *APP_ORDNER],
                                    cwd=WURZEL, capture_output=True, text=True, check=True).stdout.split()
    except subprocess.CalledProcessError:
        hinweise.append(f"Version: Vergleich mit {basis} nicht möglich, Prüfung übersprungen.")
        return
    if geaendert and version(alt) == version(neu):
        fehler.append(f"Version: {', '.join(geaendert[:5])} geändert, die Version ({version(neu)}) aber nicht hochgezählt.")


def pruefe_tests():
    if not os.path.isdir(pfad("tests")):
        hinweise.append("Tests: noch kein Ordner tests/.")
        return
    dateien = sorted("tests/" + d for d in os.listdir(pfad("tests")) if d.endswith(".test.js"))
    if not dateien:
        hinweise.append("Tests: keine Dateien *.test.js in tests/.")
        return
    r = subprocess.run(["node", "--test", *dateien], cwd=WURZEL, capture_output=True, text=True)
    zusammen = [z for z in r.stdout.splitlines() if re.match(r"# (tests|pass|fail) ", z)]
    print("Tests: " + ", ".join(z[2:] for z in zusammen))
    if r.returncode:
        print(r.stdout[-4000:], r.stderr[-2000:])
        fehler.append("Tests: mindestens ein Test schlägt fehl (siehe Ausgabe oben).")


def main():
    basis = sys.argv[sys.argv.index("--basis") + 1] if "--basis" in sys.argv else None
    deckel = lade_deckel()
    pruefe_zeilen(deckel)
    pruefe_start(deckel)
    pruefe_syntax()
    pruefe_dienste()
    pruefe_farben()
    pruefe_schrift()
    pruefe_ungenutzt(deckel)
    pruefe_version(basis)
    pruefe_tests()
    for h in hinweise:
        print("Hinweis:", h)
    for f in fehler:
        print("FEHLER:", f)
    print("Alles in Ordnung." if not fehler else f"{len(fehler)} Fehler.")
    sys.exit(1 if fehler else 0)


if __name__ == "__main__":
    main()
