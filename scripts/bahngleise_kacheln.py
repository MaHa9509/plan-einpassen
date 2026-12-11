#!/usr/bin/env python3
"""Gleis-Kacheln für die Gleis-Info in „Plan einpassen“ erzeugen.

Eingabe: GeoJSON-Sequence (osmium export -f geojsonseq) mit OSM-Wegen railway=rail/light_rail/narrow_gauge/subway.
Ausgabe: Ordner mit einer JSON-Datei je Kachel (0,2° x 0,2°) und einer index.json.

Kachel-Datei bahngleise/<zeile>_<spalte>.json, zeile=floor(lat*5), spalte=floor(lon*5):
  {"t": [ {Merkmale}, ... ],                 # jede Merkmal-Kombination nur einmal
   "w": [ [osm_id, t_index, [lat0, lon0, dlat1, dlon1, ...]], ... ]}
Koordinaten in 1e-5 Grad (ca. 1 m) als ganze Zahlen, ab dem zweiten Punkt als Differenz.
Dazu bahngleise/strecken.json für die Bahn-km-Suche: {"stand": …, "s": {Streckennummer: [Kacheln]}}.
Die Linien werden mit 1 m Toleranz vereinfacht.

Nur Python-Standardbibliothek.
Aufruf: python3 bahngleise_kacheln.py eingabe.geojsonseq ausgabeordner [stand]
"""
import json, math, os, sys, datetime

GROESSE = 0.2
FAKTOR = round(1 / GROESSE)
Q = 1e5                 # Quantisierung: 1e-5 Grad
TOLERANZ_M = 1.0        # Vereinfachung in Metern

# Merkmale, die in die Gleis-Info übernommen werden
SCHLUESSEL = [
    "railway", "ref", "name", "usage", "service", "railway:track_ref", "operator",
    "electrified", "voltage", "frequency", "maxspeed", "maxspeed:forward", "maxspeed:backward",
    "gauge", "tracks", "highspeed", "railway:traffic_mode", "railway:preferred_direction",
    "railway:pzb", "railway:lzb", "railway:etcs", "railway:radio", "railway:tilting",
    "bridge", "bridge:name", "tunnel", "tunnel:name", "embankment", "cutting",
]


def vereinfachen(pts):
    """Douglas-Peucker in einer lokalen ebenen Näherung (Meter)."""
    if len(pts) < 3:
        return pts
    lat0 = math.radians(pts[0][0])
    kx, ky = 111320 * math.cos(lat0), 110540
    xy = [((p[1]) * kx, p[0] * ky) for p in pts]
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stapel = [(0, len(pts) - 1)]
    while stapel:
        a, b = stapel.pop()
        ax, ay = xy[a]; bx, by = xy[b]
        dx, dy = bx - ax, by - ay
        L2 = dx * dx + dy * dy
        best, bi = -1.0, -1
        for i in range(a + 1, b):
            px, py = xy[i]
            if L2 == 0:
                d = math.hypot(px - ax, py - ay)
            else:
                t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / L2))
                d = math.hypot(px - (ax + t * dx), py - (ay + t * dy))
            if d > best:
                best, bi = d, i
        if best > TOLERANZ_M:
            keep[bi] = True
            stapel += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]


def zellen(pts):
    """Alle Kacheln, die die Linie berührt (Segmente werden abgetastet)."""
    z = set()
    for i, (la, lo) in enumerate(pts):
        z.add((math.floor(la * FAKTOR), math.floor(lo * FAKTOR)))
        if i:
            pla, plo = pts[i - 1]
            n = int(max(abs(la - pla), abs(lo - plo)) / (GROESSE / 4))
            for k in range(1, n + 1):
                t = k / (n + 1)
                z.add((math.floor((pla + t * (la - pla)) * FAKTOR), math.floor((plo + t * (lo - plo)) * FAKTOR)))
    return z


def kodieren(pts):
    out, pl, po = [], None, None
    for la, lo in pts:
        a, b = round(la * Q), round(lo * Q)
        if pl is None:
            out += [a, b]
        else:
            out += [a - pl, b - po]
        pl, po = a, b
    return out


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    ein, aus = sys.argv[1], sys.argv[2]
    stand = sys.argv[3] if len(sys.argv) > 3 else datetime.date.today().isoformat()
    kacheln = {}          # key -> {"t": {json_tags: idx}, "w": [...]}
    strecken = {}         # Streckennummer -> Kacheln
    n_wege = n_punkte = 0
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
            if g.get("type") != "LineString":
                continue
            props = ft.get("properties") or {}
            wid = ft.get("id") or props.get("@id") or 0
            if isinstance(wid, str):
                wid = int("".join(c for c in wid if c.isdigit()) or 0)
            tags = {k: str(props[k])[:60] for k in SCHLUESSEL if k in props}
            pts = vereinfachen([(c[1], c[0]) for c in g["coordinates"]])
            if len(pts) < 2:
                continue
            tkey = json.dumps(tags, sort_keys=True, ensure_ascii=False)
            geo = kodieren(pts)
            n_wege += 1; n_punkte += len(pts)
            refs = [x.strip() for x in tags.get("ref", "").split(";") if x.strip()]
            for (r, c) in zellen(pts):
                for ref in refs:
                    strecken.setdefault(ref, set()).add(f"{r}_{c}")
                k = kacheln.setdefault(f"{r}_{c}", {"t": {}, "w": []})
                ti = k["t"].setdefault(tkey, len(k["t"]))
                k["w"].append([wid, ti, geo])

    os.makedirs(aus, exist_ok=True)
    for alt in os.listdir(aus):
        if alt.endswith(".json"):
            os.remove(os.path.join(aus, alt))
    groesse = 0
    for key, k in kacheln.items():
        tlist = [None] * len(k["t"])
        for tk, i in k["t"].items():
            tlist[i] = json.loads(tk)
        k["w"].sort(key=lambda w: w[0])
        p = os.path.join(aus, key + ".json")
        with open(p, "w", encoding="utf-8") as f:
            json.dump({"t": tlist, "w": k["w"]}, f, separators=(",", ":"), ensure_ascii=False)
        groesse += os.path.getsize(p)
    with open(os.path.join(aus, "index.json"), "w", encoding="utf-8") as f:
        json.dump({"stand": stand, "quelle": "OpenStreetMap (ODbL), railway=rail/light_rail/narrow_gauge/subway, Auszug Geofabrik",
                   "groesse": GROESSE, "anzahl": n_wege, "kacheln": sorted(kacheln)}, f,
                  separators=(",", ":"), ensure_ascii=False)
    with open(os.path.join(aus, "strecken.json"), "w", encoding="utf-8") as f:
        json.dump({"stand": stand, "s": {r: sorted(z) for r, z in sorted(strecken.items())}}, f, separators=(",", ":"), ensure_ascii=False)
    print(f"{len(strecken)} Streckennummern in strecken.json.")
    print(f"{n_wege} Gleisabschnitte ({n_punkte} Punkte nach Vereinfachung) in {len(kacheln)} Kacheln, "
          f"zusammen {groesse / 1e6:.1f} MB.")


if __name__ == "__main__":
    main()
