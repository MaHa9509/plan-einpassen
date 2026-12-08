# Plan einpassen

Ein einfaches Browser-Tool, um Pläne, Kartenauszüge und Orthofotos zu georeferenzieren, ohne QGIS-Kenntnisse. Ergebnis ist ein GeoTIFF, das man in QGIS einfach ins Kartenfenster zieht.

Alles läuft im Browser. Die Pläne werden nirgendwo hochgeladen.

## Benutzung

`index.html` im Browser öffnen (Chrome, Edge oder Firefox), oder über GitHub Pages aufrufen.

1. **Ort finden:** Adresse suchen. Ort (für den Dateinamen), Bundesland und Koordinatensystem werden automatisch gesetzt.
2. **Plan laden:** JPG, PNG oder PDF auswählen oder ins Fenster ziehen. Optional einen Ausschnitt wählen.
3. **Grob einpassen:**
   - Plan anfassen und ziehen = verschieben
   - Ecke ziehen = größer/kleiner (mit `Alt`: Gegenecke bleibt fest)
   - Grüner Griff ↻ = drehen (mit `Umschalt` in 5°-Schritten)
   - Oder Maßstab und DPI eintragen und „Größe nach Maßstab setzen“
+ **Feinjustieren (optional, kann übersprungen werden):** Passpunkte setzen, erst im Plan, dann im Luftbild. Das Tool zeigt die Abweichung in Metern.
   Verfahren wählbar: Helmert, affin, projektiv sowie zum Entzerren Polynom 2. Ordnung (ab 6 Punkten), Thin-Plate-Spline und Gummituch/Dreiecksnetz (je ab 3 Punkten). Bei den Entzerrungsverfahren wird das Bild neu gerechnet; GeoTIFF und KMZ (nordausgerichtet, LatLonBox) enthalten das entzerrte Bild.
4. **Speichern:** Optional einen Bereich wählen, dann GeoTIFF, KMZ (Google Earth) oder Projektdatei speichern.

Am PC stehen Rückgängig, Plan ein/aus, Fixpunkt und Bahnstrecken (🚆) immer oben in einer festen Leiste. Erledigte Schritte bekommen ein grünes ✓. Die Schritte sind klappbar: Ein Klick auf die Überschrift öffnet den Schritt, die anderen klappen zu und zeigen rechts eine Kurzinfo (Ort, Plan, Drehung, Passpunkte, Dateiname). Nach Suche, Laden und beim Setzen von Passpunkten öffnet sich der passende Schritt von selbst. Selten gebrauchte Einstellungen (Maßstab, Weiß ausblenden, Form) liegen unter „Weitere Werkzeuge“.

Dateiname: `jjmmtt_ort`, z. B. `261206_Ludwigsfelde.tif`

### Tastatur

| Taste | Wirkung |
|---|---|
| Pfeiltasten | Plan verschieben (mit `Umschalt` größere Schritte) |
| Leertaste | Plan ein-/ausblenden |
| `Strg` + `Z` | Rückgängig |
| `Esc` | Passpunkt abbrechen |

## Kartendienste

Für jedes Bundesland ist das amtliche Luftbild (DOP) hinterlegt, für einige Länder zusätzlich die Flurstücksgrenzen (ALKIS). Die Dienste stehen am Anfang des Skripts in der Tabelle `LAENDER` und lassen sich dort anpassen. Mit dem Knopf „Kartendienste aller Länder testen“ prüft man, welche Dienste erreichbar sind.

Wenn ein amtliches Luftbild nicht lädt, schaltet das Tool automatisch auf das Esri-Luftbild um.

## Quellen

Luftbilder und Karten: Vermessungsverwaltungen der Länder, BKG (basemap.de, TopPlusOpen), Esri.
Bahnstrecken (optional): OpenRailwayMap, Daten © OpenStreetMap-Mitwirkende.
Bahnkilometer (optional): Kilometersteine (`railway=milestone`) aus OpenStreetMap, Daten © OpenStreetMap-Mitwirkende (ODbL). Sichtbar ab Zoomstufe 13, volle Kilometer gelb, ab Zoomstufe 16 auch Hektometer. Keine amtlichen DB-Angaben.

## Bahnkilometer aktualisieren (GitHub Action)

Die Kilometersteine liegen als kleine Kacheldateien im Ordner `bahnkm/` und werden mit der Seite ausgeliefert. Erzeugt werden sie von der GitHub Action **„Bahnkilometer aktualisieren“** (`.github/workflows/bahnkm.yml`): Sie lädt den Deutschland-Auszug von Geofabrik, filtert die Kilometersteine mit `osmium` und schreibt die Kacheln mit `scripts/bahnkm_kacheln.py`.

- Läuft automatisch am 3. jedes Monats.
- Von Hand: auf GitHub **Actions** → **Bahnkilometer aktualisieren** → **Run workflow**.
- Ist `bahnkm/` noch leer (oder wird `index.html` lokal als Datei geöffnet), fragt das Tool ersatzweise die Overpass-API ab und versucht es bei Überlastung automatisch erneut.
