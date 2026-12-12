"""Gestörte Luftbild-, Flurstücks- und Kartendienste (DTK, historisch) der Länder (für scripts/dienste_pruefen.py): Ersatzadressen und Kandidaten.

Liefert der eingetragene Dienst kein Bild, probiert die Action die Adressen unter `alternativen` in dienste/laender.js
(Text = Adresse, die Ebene wird gesucht; oder {"url": …, "layers": …}). Die erste, die ein Bild liefert, kommt mit `url`
in dienste/status.json, und die App nimmt sie. Sonst nennt der Bericht die angebotenen Ebenen, die Antworten der
Ersatzadressen und passende Dienste aus dem GDI-DE-Geodatenkatalog.
Sucht die Action die Ebene selbst (layers leer), nennt der Bericht auch bei Erfolg die Wahl und alle angebotenen Ebenen.
"""
from dienste_pruefen import pruefe

SUCHE = {"dop": ["dop20", "dop_20", "rgb", "dop", "orthophoto", "orthofoto", "orthoimage", "luftbild"], "alkis": ["flurstueck", "flurstück", "alkis"],
         "dtk": ["dtk25", "dtk", "tk25"], "hist": ["messtischblatt", "historisch", "hist"], "hist_alt": ["uraufnahme", "historisch", "hist"]}
KATALOG = {"dop": "Orthophoto", "alkis": "Flurstück", "dtk": "Topographische Karte", "hist": "historische Karte", "hist_alt": "Uraufnahme"}


def pruefe_land(cfg, art, land, ll):
    """Gibt das Prüfergebnis (für status.json) und den Zusatz für die Berichtszeile zurück."""
    r = pruefe(cfg, ll)
    angeboten = r.pop("angeboten", [])
    if r["ok"]:   # Ebene selbst gesucht: Auswahl und Angebot zum Nachprüfen in den Bericht
        return r, (f"Gewählt `{r['layers']}`, angeboten: " + ", ".join(angeboten)) if not cfg["layers"] and angeboten else ""
    zusatz = ["Angeboten: " + (", ".join(angeboten) or "–")]
    for a in cfg.get("alternativen", []):
        alt = {"url": a, "layers": ""} if isinstance(a, str) else a
        r2 = pruefe(dict(cfg, url=alt["url"], layers=alt.get("layers", ""), suche=SUCHE[art]), ll)
        ang2 = r2.pop("angeboten", [])
        if r2["ok"]:
            r2["url"] = alt["url"]
            r2["meldung"] = ("Ausweich-Adresse " + alt["url"] + "; " + r2["meldung"]).rstrip("; ")
            return r2, ""
        zusatz.append(f"Ersatz `{alt['url']}`: {r2['meldung'][:300]}" + (f"; angeboten: {', '.join(ang2)}" if ang2 else ""))
    try:
        from schutz_pruefen import katalog_kandidaten
        kand = katalog_kandidaten(KATALOG[art], land, n=8)
        zusatz.append("Katalog: " + ("; ".join(f"`{u}` ({t})" for u, t in kand) or "kein Treffer"))
    except Exception as e:
        zusatz.append(f"Katalog nicht erreichbar ({e})")
    return r, "<br>".join(zusatz)
