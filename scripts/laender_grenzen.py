#!/usr/bin/env python3
"""Landesgrenzen für „Plan einpassen“ aufbereiten.

Eingabe: GeoJSON-Sequence (osmium export -f geojsonseq) mit den Flächen der Bundesländer
(OSM-Relationen boundary=administrative, admin_level=4, Merkmal ISO3166-2=DE-xx).
Ausgabe: grenzen/laender.json
  {"stand": "...", "toleranz_m": 15,
   "laender": {"BY": {"bbox": [süd, west, nord, ost], "p": [ [ring, ring, ...], ... ]}, ...}}
Je Fläche (Polygon) die Ringe: erster = Außengrenze, weitere = Löcher (z. B. Berlin in Brandenburg).
Ring = [lat0, lon0, dlat1, dlon1, ...] in 1e-5 Grad, ab dem zweiten Punkt als Differenz.
Das Tool setzt damit das Bundesland automatisch und schneidet die Luftbilder an der Landesgrenze ab.

Nur Python-Standardbibliothek.
Aufruf: python3 laender_grenzen.py eingabe.geojsonseq ausgabe.json [stand]
"""
import json, math, os, sys, datetime

Q = 1e5
TOLERANZ_M = 15.0


def vereinfachen(pts, tol):
    if len(pts) < 4:
        return pts
    lat0 = math.radians(pts[0][0]); kx, ky = 111320 * math.cos(lat0), 110540
    xy = [(p[1] * kx, p[0] * ky) for p in pts]
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    # Ring: am weitesten entfernten Punkt vom Start zusätzlich festhalten, damit der Ring nicht kollabiert
    far = max(range(len(pts)), key=lambda i: (xy[i][0] - xy[0][0]) ** 2 + (xy[i][1] - xy[0][1]) ** 2)
    keep[far] = True
    stapel = [(0, far), (far, len(pts) - 1)]
    while stapel:
        a, b = stapel.pop()
        if b - a < 2:
            continue
        ax, ay = xy[a]; bx, by = xy[b]; dx, dy = bx - ax, by - ay; L2 = dx * dx + dy * dy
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
        if best > tol:
            keep[bi] = True; stapel += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]


def kodieren(pts):
    out, pl, po = [], 0, 0
    for la, lo in pts:
        a, b = round(la * Q), round(lo * Q)
        out += [a - pl, b - po]; pl, po = a, b
    return out


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    ein, aus = sys.argv[1], sys.argv[2]
    stand = sys.argv[3] if len(sys.argv) > 3 else datetime.date.today().isoformat()
    laender = {}
    with open(ein, encoding="utf-8") as f:
        for zeile in f:
            zeile = zeile.strip().lstrip("\x1e")
            if not zeile:
                continue
            try:
                ft = json.loads(zeile)
            except ValueError:
                continue
            pr = ft.get("properties") or {}
            iso = pr.get("ISO3166-2", "")
            if not iso.startswith("DE-") or str(pr.get("admin_level")) != "4":
                continue
            g = ft.get("geometry") or {}
            polys = [g["coordinates"]] if g.get("type") == "Polygon" else g.get("coordinates", []) if g.get("type") == "MultiPolygon" else []
            k = iso[3:]
            e = laender.setdefault(k, {"p": [], "bbox": [90, 180, -90, -180]})
            for poly in polys:
                ringe = []
                for i, ring in enumerate(poly):
                    pts = vereinfachen([(c[1], c[0]) for c in ring], TOLERANZ_M)
                    if len(pts) < 4:
                        if i == 0:
                            break          # Außenring zu klein (Inselchen): ganze Fläche weglassen
                        continue
                    ringe.append(kodieren(pts))
                    if i == 0:
                        b = e["bbox"]
                        for la, lo in pts:
                            b[0] = min(b[0], la); b[1] = min(b[1], lo); b[2] = max(b[2], la); b[3] = max(b[3], lo)
                if ringe:
                    e["p"].append(ringe)
    for e in laender.values():
        e["bbox"] = [round(v, 4) for v in e["bbox"]]
    os.makedirs(os.path.dirname(aus) or ".", exist_ok=True)
    with open(aus, "w", encoding="utf-8") as f:
        json.dump({"stand": stand, "toleranz_m": TOLERANZ_M, "laender": dict(sorted(laender.items()))}, f, separators=(",", ":"))
    n = sum(len(r) // 2 for e in laender.values() for p in e["p"] for r in p)
    print(f"{len(laender)} Länder, {n} Punkte, {os.path.getsize(aus) / 1e6:.1f} MB.")
    if len(laender) != 16:
        print("WARNUNG: nicht 16 Länder gefunden:", sorted(laender))


if __name__ == "__main__":
    main()
