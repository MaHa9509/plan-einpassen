"""Neue Daten für die Action „Kartendienste prüfen“ (aufgerufen aus dienste_pruefen.py mit dienste/neu.js).

Listet je Dienst die angebotenen Ebenen und sucht im GDI-DE-Geodatenkatalog weitere Dienste und Downloads zu den Themen,
bei laender = true je Bundesland. Nur Bericht: eingetragen wird von Hand.
"""
from concurrent.futures import ThreadPoolExecutor
from dienste_pruefen import capabilities
from schutz_pruefen import katalog_kandidaten, DOWNLOADS


def pruefe_neu(cfg, laender):
    z = []
    for d in cfg.get("dienste", []):
        try:
            vorhanden, systeme, _ = capabilities(d)
            passt = lambda n: any(w.lower() in (n + " " + vorhanden[n]).lower() for w in d.get("suche", []))
            ebenen = ", ".join(f"`{n}` ({vorhanden[n]})" for n in sorted(vorhanden, key=lambda n: not passt(n))[:40])   # passende zuerst
            z.append(f"- **{d['name']}** `{d['url']}`: ✅ {len(vorhanden)} Ebenen"
                     + ("" if "EPSG:3857" in systeme else " (ohne EPSG:3857)") + f": {ebenen}")
        except Exception as e:
            z.append(f"- **{d['name']}** `{d['url']}`: ❌ {str(e)[:200]}")
        print("neu", d["name"], z[-1][:120], flush=True)
    for t in cfg.get("katalog", []):
        orte = [v.get("name", k) for k, v in laender.items()] if t.get("laender") else [""]
        z.append(f"- **{t['thema']}**:")

        def zeile(ort):   # je Land eigene Katalogsuche; DOWNLOADS ist je Land getrennt, darum gleichzeitig möglich
            try:
                kand = katalog_kandidaten(t["worte"], ort, n=3)
                dl = list(DOWNLOADS.get(ort, {}).items())[:2]
            except Exception as e:
                return f"  - {ort or 'bundesweit'}: Katalog nicht erreichbar ({e})"
            return (f"  - {ort or 'bundesweit'}: " + ("; ".join(f"`{u}` ({ti})" for u, ti in kand) if kand else "kein Treffer")
                    + "".join(f"; Download `{u}` ({ti})" for u, ti in dl))
        with ThreadPoolExecutor(8) as ex:
            z += list(ex.map(zeile, orte))
        print("neu", t["thema"], flush=True)
    return z
