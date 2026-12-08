"""Designregeln (docs/entscheidungen/design.md) für scripts/pruefen.py: Farben, Schrift, Ecken und Abstände, Variablen, Symbole, Texte."""
import re

DATEIEN, LESEN, fehler, APP_ORDNER = [], None, [], ()


def pruefe_design(dateien, lesen, fehlerliste, app_ordner):
    global DATEIEN, LESEN, fehler, APP_ORDNER
    DATEIEN, LESEN, fehler, APP_ORDNER = dateien, lesen, fehlerliste, app_ordner
    pruefe_farben()
    pruefe_schrift()
    pruefe_masse()
    pruefe_variablen()
    pruefe_symbole()
    pruefe_texte()


def pruefe_farben():
    """Farbwerte nur in css/farben.css; sonst var(--…) bzw. farbe("…") (docs/entscheidungen/design.md)."""
    hexwert = re.compile(r"(?<![\w$&])#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b(?![\w-])")
    for r in DATEIEN:
        if r == "css/farben.css" or not (r == "index.html" or (r.startswith(APP_ORDNER) and r.endswith((".js", ".css")))):
            continue
        for i, z in enumerate(LESEN(r).split("\n"), 1):
            for m in hexwert.finditer(z):
                if not re.search(r"[$(]\(?[\"'`]$|querySelector\w*\([\"'`][^\"'`]*$|href=\"$", z[:m.start()]):
                    fehler.append(f"Farben: {r}:{i} {m.group(0)} – Farben nur in css/farben.css, sonst var(--…) bzw. farbe(\"…\").")


def pruefe_schrift():
    """Schriftgrößen nur in css/schrift.css; sonst var(--schrift…). Ausnahme: Druckblatt der Lärmmessung (feste Größe)."""
    groesse = re.compile(r"font(?:-size)?:\s*(?:\d00\s+)?\d+(?:\.\d+)?(?:px|rem|em|pt)")
    for r in DATEIEN:
        if r == "css/schrift.css" or not (r == "index.html" or (r.startswith(APP_ORDNER) and r.endswith((".js", ".css")))):
            continue
        t = LESEN(r)
        for m in groesse.finditer(t):
            zeile = t[:m.start()].count("\n") + 1
            vor = t[max(t.rfind("}", 0, m.start()), t.rfind("\n", 0, m.start()) - 200, 0):m.start()]
            if r.endswith(".js") and re.search(r"\.font\s*=\s*[\"'`][^\"'`]*$", t[max(0, m.start() - 40):m.start()]):
                continue   # Canvas (Bild, Druck): feste Größe in px
            if re.search(r"#lmLegende|\.lmPt|\.lmDl|#lmBlatt", vor.split("{")[0] if "{" in vor else ""):
                continue
            fehler.append(f"Schrift: {r}:{zeile} {m.group(0)} – Schriftgrößen nur in css/schrift.css, sonst var(--schrift…).")


def pruefe_masse():
    """Ecken nur über var(--ecke…) aus css/masse.css (oder 50 %, 0); Abstände auf dem 4-px-Raster (bis 3 px Feinarbeit)."""
    abstand = re.compile(r"(?:padding|margin|gap)(?:-top|-bottom|-left|-right)?:([^;\"'}]+)")
    for r in DATEIEN:
        if r == "css/masse.css" or not (r == "index.html" or (r.startswith("css/") and r.endswith(".css"))):
            continue
        for i, z in enumerate(LESEN(r).split("\n"), 1):
            for m in re.finditer(r"border-radius:([^;\"'}]+)", z):
                if any(w not in ("0", "50%") and not w.startswith("var(--ecke") for w in m.group(1).replace("!important", "").split()):
                    fehler.append(f"Ecken: {r}:{i} {m.group(0)} – nur var(--ecke…) aus css/masse.css, 50 % oder 0.")
            for m in abstand.finditer(z):
                for w in re.findall(r"(\d+(?:\.\d+)?)px", m.group(1)):
                    n = float(w)
                    if not (n <= 3 or n in (4, 8, 12, 16, 24) or (n >= 32 and n % 4 == 0)):
                        fehler.append(f"Abstände: {r}:{i} {m.group(0).strip()} – Raster 4, 8, 12, 16, 24 px (bis 3 px Feinarbeit).")


def pruefe_variablen():
    """Jede verwendete Variable var(--…) bzw. farbe("…") muss in css/ definiert sein (Tippfehler fallen sonst nicht auf)."""
    css = "".join(LESEN(r) for r in DATEIEN if r.startswith("css/") and r.endswith(".css"))
    da = set(re.findall(r"(--[\w-]+)\s*:", css))
    for r in DATEIEN:
        if not (r == "index.html" or (r.startswith(APP_ORDNER) and r.endswith((".js", ".css")))):
            continue
        t = LESEN(r)
        for n in sorted(set(re.findall(r"var\((--[\w-]+)", t)) | {"--" + x for x in re.findall(r"farbe\(\"([\w-]+)\"\)", t)}):
            if n not in da:
                fehler.append(f"Variablen: {r} nutzt {n}, das in css/ nicht definiert ist.")


def pruefe_symbole():
    """Symbole nur aus vendor/lucide-1.89.0/symbole.js über sym("…") bzw. data-sym="…", keine Emoji (sehen je Gerät anders aus).
    Erlaubt bleiben Textzeichen wie ✓ ✕ ▸ ↻."""
    emoji = re.compile("[\U0001F000-\U0001FAFF\u2600-\u26FF\u2B50\u2B55]")
    da = set(re.findall(r'^ "([\w-]+)":', LESEN("vendor/lucide-1.89.0/symbole.js"), re.M))
    for r in DATEIEN:
        if not (r == "index.html" or (r.startswith(APP_ORDNER) and r.endswith((".js", ".css")))):
            continue
        t = LESEN(r)
        for m in emoji.finditer(t):
            fehler.append(f"Symbole: {r}:{t[:m.start()].count(chr(10)) + 1} {m.group(0)} – keine Emoji, Symbole über sym(\"…\") aus vendor/lucide-1.89.0/symbole.js.")
        for n in sorted(set(re.findall(r'(?:sym\(|data-sym=|symbol:)"([\w-]+)"', t)) - da):
            fehler.append(f"Symbole: {r} nutzt „{n}“, das in vendor/lucide-1.89.0/symbole.js fehlt.")


def pruefe_texte():
    """Texte neutral im Infinitiv, ohne „Bitte“ und ohne Anrede (du/Sie); Abkürzungen mit Leerzeichen („z. B.“)."""
    regeln = [(re.compile(r"\b(?:z|d|u)\.(?:B|h|a)\."), "Abkürzung mit Leerzeichen schreiben („z. B.“, „d. h.“, „u. a.“)"),
              (re.compile(r"\b(?:Sie|Ihr|Ihre[nmrs]?|Ihnen|du|dich|dir|dein\w*)\b"), "keine Anrede, neutral im Infinitiv („Plan laden.“)"),
              (re.compile(r"[\"'`>]\s*Bitte\b|\.\s+Bitte\b"), "Anweisungen ohne „Bitte“ („Zuerst einen Plan laden.“)")]
    for r in DATEIEN:
        if not (r == "index.html" or (r.startswith(APP_ORDNER) and r.endswith(".js"))):
            continue
        t = LESEN(r)
        teile = [(0, t)] if r == "index.html" else [(m.start(), m.group(0)) for m in re.finditer(r'"[^"\n]*"|`[^`]*`', t)]   # in JS nur Zeichenketten
        for start, text in teile:
            for muster, regel in regeln:
                for m in muster.finditer(text):
                    fehler.append(f"Texte: {r}:{t[:start + m.start()].count(chr(10)) + 1} „{m.group(0).strip()}“ – {regel}.")
