"""Capabilities aller Dienste gleichzeitig vorab lesen (für scripts/dienste_pruefen.py, Action „Kartendienste prüfen“).

Die Prüfung danach läuft der Reihe nach und nimmt die Capabilities aus dem Zwischenspeicher CAPS. So dauert ein Lauf
wenige Minuten statt einer halben Stunde, auch wenn einzelne Dienste langsam sind oder nicht antworten.
Fehler bleiben hier still: die eigentliche Prüfung liest den Dienst dann erneut und meldet den Fehler.
"""
import time
from concurrent.futures import ThreadPoolExecutor
from dienste_pruefen import CAPS, _capabilities


def vorab_lesen(cfgs, threads=16):
    def lies(k):
        try:
            CAPS[k] = _capabilities({"url": k[0]}, k[1])
        except Exception:
            pass
    ks = list(dict.fromkeys((c["url"], c.get("version", "1.1.1")) for c in cfgs if c and c.get("url")))
    with ThreadPoolExecutor(threads) as ex:
        list(ex.map(lies, ks))


def vorab_alle(laender, sd, sl, nd):
    """Alle Dienste aus dienste/laender.js, schutzgebiete.js, schutz_laender.js und neu.js."""
    t0 = time.time()
    vorab_lesen([c.get(a) for c in laender.values() for a in ("dop", "alkis", "dtk", "hist", "hist_alt")]
                + list(sd.get("dienste", {}).values()) + list(sl.get("bund", {}).values())
                + [c for arten in sl.get("laender", {}).values() for c in (arten or {}).values()] + nd.get("dienste", []))
    print(f"Capabilities vorab gelesen: {len(CAPS)} Dienste in {time.time() - t0:.0f} s", flush=True)
