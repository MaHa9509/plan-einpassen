"""Ebenen im Dienst finden (für scripts/dienste_pruefen.py): per Suchwort, neuere Jahreszahl, ähnlicher Name."""
import re


def fremd(text, laender):
    """Nennt der Text ein anderes Land? „Sachsen“ zählt nicht in „Niedersachsen“ oder „Sachsen-Anhalt“."""
    return any(re.search(r"(?<![a-zäöüß])" + re.escape(l.lower()) + r"(?![a-zäöüß-])", text.lower()) for l in laender or [])


# Neben-Ebenen (Metadaten, Aktualitätsübersicht, Blattschnitt, Schwarz-Weiß, Grau, Gitter): nur, wenn es keine andere gibt
NEBEN = re.compile(r"info|metadat|übersicht|uebersicht|aktualit|blattschnitt|schwarz|grau|gitter|nodata|(^|[_ ])(sw|ndat|utmg)($|[_ ])", re.I)


def per_suchwort(woerter, vorhanden, fremde=None):
    """Ebene, deren Name oder Titel ein Suchwort enthält; das erste Wort mit Treffer zählt, bei mehreren der kürzeste Name.
    Ebenen, die ein anderes Land nennen (fremde), zählen nicht; Neben-Ebenen (NEBEN) nur, wenn keine andere passt."""
    for w in [x.lower() for x in (woerter or []) if x]:
        kand = [n for n, t in vorhanden.items() if (w in n.lower() or w in t.lower()) and not fremd(n + " " + t, fremde)]
        haupt = [n for n in kand if not NEBEN.search(n + " " + vorhanden[n])]
        if kand:
            return min(haupt or kand, key=lambda n: (len(n), n))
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


def per_titel(titel, vorhanden):
    """Ebenen über ihren gleichbleibenden Titel finden (Niedersachsen hängt wechselnde Zahlen an die Namen).
    Gibt die aktuellen Namen und die nicht gefundenen Titel zurück; Groß- und Kleinschreibung zählt nicht."""
    nach_titel = {t.strip().lower(): n for n, t in vorhanden.items()}
    namen = [nach_titel.get(t.strip().lower()) for t in titel]
    return [n for n in namen if n], [t for t, n in zip(titel, namen) if not n]
