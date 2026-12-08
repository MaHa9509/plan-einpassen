#!/usr/bin/env python3
"""Bahnkilometer-Kacheln für „Plan einpassen“ erzeugen.

Eingabe: GeoJSON-Sequence (osmium export -f geojsonseq) mit OSM-Knoten railway=milestone.
Ausgabe: Ordner mit einer JSON-Datei je Kachel (0,2° x 0,2°) und einer index.json.

Kachel-Datei bahnkm/<zeile>_<spalte>.json, zeile=floor(lat*5), spalte=floor(lon*5):
  [[lat, lon, km, "Streckennummer"], ...]
index.json:
  {"stand": "JJJJ-MM-TT", "quelle": "...", "groesse": 0.2, "anzahl": n, "kacheln": ["zeile_spalte", ...]}

Nur Python-Standardbibliothek.
Aufruf: python3 bahnkm_kacheln.py eingabe.geojsonseq ausgabeordner [stand]
"""
import json, math, os, re, sys, datetime

GROESSE = 0.2          # Kachelgröße in Grad
FAKTOR = round(1 / GROESSE)


def km_wert(tags):
    """Kilometer aus railway:position(:exact) lesen, z. B. '12.4', '12,400', 'mi:3.5'."""
    roh = tags.get("railway:position:exact") or tags.get("railway:position")
    if not roh:
        return None
    roh = re.sub(r"^[a-z]+:", "", str(roh).strip(), flags=re.I).replace(",", ".")
    m = re.search(r"-?\d+(\.\d+)?", roh)
    if not m:
        return None
    v = float(m.group(0))
    return v if -1000 < v < 10000 else None


def strecke(tags):
    return (tags.get("railway:track_ref") or tags.get("ref") or "")[:12]


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    ein, aus = sys.argv[1], sys.argv[2]
    stand = sys.argv[3] if len(sys.argv) > 3 else datetime.date.today().isoformat()
    kacheln, n, ohne = {}, 0, 0
    with open(ein, encoding="utf-8") as f:
        for zeile in f:
            zeile = zeile.strip().lstrip("\x1e")
            if not zeile:
                continue
            try:
                ft = json.loads(zeile)
            except ValueError:
                continue
            g = ft.get("geometry") or {}
            if g.get("type") != "Point":
                continue
            lon, lat = g["coordinates"][:2]
            tags = ft.get("properties") or {}
            v = km_wert(tags)
            if v is None:
                ohne += 1
                continue
            key = f"{math.floor(lat * FAKTOR)}_{math.floor(lon * FAKTOR)}"
            kacheln.setdefault(key, []).append([round(lat, 6), round(lon, 6), round(v, 3), strecke(tags)])
            n += 1

    os.makedirs(aus, exist_ok=True)
    for alt in os.listdir(aus):                      # alte Kacheln entfernen
        if alt.endswith(".json"):
            os.remove(os.path.join(aus, alt))
    for key, pts in kacheln.items():
        pts.sort()
        with open(os.path.join(aus, key + ".json"), "w", encoding="utf-8") as f:
            json.dump(pts, f, separators=(",", ":"), ensure_ascii=False)
    with open(os.path.join(aus, "index.json"), "w", encoding="utf-8") as f:
        json.dump({"stand": stand, "quelle": "OpenStreetMap (ODbL), railway=milestone, Auszug Geofabrik",
                   "groesse": GROESSE, "anzahl": n, "kacheln": sorted(kacheln)}, f,
                  separators=(",", ":"), ensure_ascii=False)
    print(f"{n} Kilometersteine in {len(kacheln)} Kacheln, {ohne} ohne lesbare Kilometerangabe übersprungen.")


if __name__ == "__main__":
    main()
