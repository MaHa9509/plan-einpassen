"""Einen Punkt in einem Gebiet eines WMS finden (für die Action „Kartendienste prüfen“, aufgerufen aus schutz_pruefen.py).

Der Prüfpunkt an der Landeshauptstadt liegt meist in keinem Wasserschutzgebiet, der Bericht zeigt dann keine Felder.
punkt_im_gebiet holt ein kleines Kartenbild des Dienstes über dem ganzen Land, nimmt das eingefärbte Pixel mit den
meisten eingefärbten Nachbarn, holt um dieses Pixel ein zweites, feineres Bild und gibt dessen innersten eingefärbten
Punkt zurück. Dort fragt der Bericht dann die Felder ab (klick). Nur Python-Standardbibliothek: PNG liest png_pixel.
"""
import math, struct, zlib
from dienste_pruefen import hole, mit_parametern
R = 6378137.0
N = 128   # Bildgröße in Pixeln


def png_pixel(body):
    """PNG (8 Bit je Kanal oder Palette mit 1–8 Bit, ohne Interlace) → (Breite, Höhe, Liste von Zeilen mit (r, g, b, a))."""
    if body[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    pos, idat, pal, trns = 8, b"", [], b""
    while pos < len(body):
        n, typ = struct.unpack(">I4s", body[pos:pos + 8]); d = body[pos + 8:pos + 8 + n]; pos += 12 + n
        if typ == b"IHDR":
            w, h, tiefe, farbtyp, _, _, interlace = struct.unpack(">IIBBBBB", d)
        elif typ == b"PLTE":
            pal = [tuple(d[i:i + 3]) for i in range(0, len(d), 3)]
        elif typ == b"tRNS":
            trns = d
        elif typ == b"IDAT":
            idat += d
    kanaele = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}.get(farbtyp)
    if interlace or not kanaele or (tiefe != 8 and farbtyp != 3):
        return None
    roh, bpp = zlib.decompress(idat), max(1, kanaele * tiefe // 8)
    zb = (w * kanaele * tiefe + 7) // 8
    zeilen, vorher, i = [], bytearray(zb), 0
    for _ in range(h):
        f, z = roh[i], bytearray(roh[i + 1:i + 1 + zb]); i += 1 + zb
        for x in range(zb):   # Filter der Zeile rückgängig machen
            a = z[x - bpp] if x >= bpp else 0; b = vorher[x]; c = vorher[x - bpp] if x >= bpp else 0
            if f == 1: z[x] = (z[x] + a) & 255
            elif f == 2: z[x] = (z[x] + b) & 255
            elif f == 3: z[x] = (z[x] + (a + b) // 2) & 255
            elif f == 4:
                p = a + b - c; pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                z[x] = (z[x] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        vorher = z
        if farbtyp == 3:
            idx = [(z[(x * tiefe) // 8] >> (8 - tiefe - (x * tiefe) % 8)) & ((1 << tiefe) - 1) for x in range(w)]
            zeilen.append([pal[k] + ((trns[k] if k < len(trns) else 255),) if k < len(pal) else (0, 0, 0, 0) for k in idx])
        else:
            px = [tuple(z[x * kanaele:(x + 1) * kanaele]) for x in range(w)]
            zeilen.append([(p[0], p[0], p[0], p[1] if farbtyp == 4 else 255) if farbtyp in (0, 4)
                           else (p[0], p[1], p[2], p[3] if farbtyp == 6 else 255) for p in px])
    return w, h, zeilen


def farbig(p):
    """Eingefärbt: nicht durchsichtig und nicht (fast) weiß."""
    return p[3] > 40 and min(p[:3]) < 235


def innerstes(zeilen):
    """(x, y) des eingefärbten Pixels, das am weitesten von nicht eingefärbten Pixeln und vom Bildrand entfernt ist, sonst None."""
    h, w = len(zeilen), len(zeilen[0])
    d = [[10 ** 6 if farbig(p) else 0 for p in z] for z in zeilen]
    for y in range(h):   # Abstandstransformation in zwei Durchgängen (Schachbrett-Abstand), Bildrand zählt als nicht eingefärbt
        for x in range(w):
            if d[y][x]:
                d[y][x] = min(d[y][x], 1 + min(d[y - 1][x] if y else 0, d[y][x - 1] if x else 0,
                                               d[y - 1][x - 1] if x and y else 0, d[y - 1][x + 1] if y and x < w - 1 else 0))
    best, wert = None, 0
    for y in reversed(range(h)):
        for x in reversed(range(w)):
            if d[y][x]:
                d[y][x] = min(d[y][x], 1 + min(d[y + 1][x] if y < h - 1 else 0, d[y][x + 1] if x < w - 1 else 0,
                                               d[y + 1][x + 1] if x < w - 1 and y < h - 1 else 0, d[y + 1][x - 1] if y < h - 1 and x else 0))
                if d[y][x] >= wert:
                    best, wert = (x, y), d[y][x]
    return best


def _merc(lat, lng):
    return math.radians(lng) * R, math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)) * R


def _bild(url, layers, version, x0, y0, x1, y1):
    v = version or "1.3.0"
    p = {"SERVICE": "WMS", "REQUEST": "GetMap", "VERSION": v, "LAYERS": layers, "STYLES": "", "FORMAT": "image/png",
         "TRANSPARENT": "TRUE", "WIDTH": N, "HEIGHT": N, ("CRS" if v >= "1.3" else "SRS"): "EPSG:3857", "BBOX": f"{x0},{y0},{x1},{y1}"}
    _, ct, body = hole(mit_parametern(url, p), versuche=2)
    return png_pixel(body) if ct.startswith("image/png") else None


def punkt_im_gebiet(url, layers, version, bbox):
    """bbox [süd, west, nord, ost] in Grad → [lat, lng] eines Punkts im Gebiet oder None."""
    x0, y0 = _merc(bbox[0], bbox[1]); x1, y1 = _merc(bbox[2], bbox[3])
    for stufe in range(2):
        b = _bild(url, layers, version, x0, y0, x1, y1)
        p = b and innerstes(b[2])
        if not p:
            return None
        sx, sy = (x1 - x0) / N, (y1 - y0) / N
        mx, my = x0 + (p[0] + .5) * sx, y1 - (p[1] + .5) * sy   # Pixelmitte; Bildzeilen laufen von Norden nach Süden
        if stufe == 0:   # zweites Bild: 5 × 5 Pixel um den Treffer
            x0, x1, y0, y1 = mx - 2.5 * sx, mx + 2.5 * sx, my - 2.5 * sy, my + 2.5 * sy
    lat = math.degrees(2 * math.atan(math.exp(my / R)) - math.pi / 2)
    return [round(lat, 5), round(math.degrees(mx / R), 5)]
