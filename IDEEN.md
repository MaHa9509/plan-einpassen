# Ideen für UBÜ Maps

Sammlung künftiger Pläne, noch ohne Entscheidung. Neue Ideen kommen hier hinein, auch nebenbei im Gespräch genannte.
Ist eine Idee beschlossen, wandert sie in den Fahrplan in `KONZEPT.md`; hier bleibt ein Verweis.

Stand: **offen** (nur notiert) · **besprochen** (Vorschlag liegt vor) · **beschlossen** (im Fahrplan) · **erledigt** (mit Version)

## Vorlage

```
### Titel
- Modus: Georeferenzierung / Lärmmessung / Karten / alle
- Worum geht es, welchen Nutzen hat es?
- Stand: offen
```

## Ideen

### Begehungsnotiz mit Foto
- Modus: Karten
- Standpunkt mit Foto, Kategorie (Mangel, Maßnahme, Fund) und Frist für die UBB-Dokumentation.
- Stand: verworfen am 2026-12-12, in Onsite gelöst

### Denkmale der Länder
- Modus: Karten (Gruppe Denkmal)
- Bau- und Bodendenkmale als Kartenebene, wo die Länder sie öffentlich anbieten. Die amtlichen Denkmallisten (meist PDF, ohne Flächen) als Link je Land.
- Stand: besprochen; Kategorien und Link-Liste seit Version 2026-12-09 za angelegt, Dienste und Listen-Adressen noch offen (Katalogsuche der Action)

### Gemeinsame Projektdatei
- Modus: alle
- Eine Datei je Bauvorhaben mit Plan und Passpunkten, Lärm-Messpunkten und gewählten Schutzgebieten, die alle Modi öffnen (Schritt 4 in `KONZEPT.md`).
- Stand: begonnen (Projekte mit mehreren Plänen seit Version 2026-12-09 ze; Standpunkte, Lärm und Schutzgebietswahl offen)

### Luftbilder Baden-Württemberg und Sachsen reparieren
- Modus: Georeferenzierung, Karten
- Die amtlichen Luftbilder (DOP) von BW und SN sind laut „Kartendienste prüfen“ gestört; dort erscheint das Esri-Luftbild. Seit Version 2026-12-11 d meldet die App das (Dienst-Ampel).
- Stand: erledigt, beide laufen laut Prüfung vom 2026-12-12

### Umbenennung in `ubue-maps`
- Modus: alle
- Repository und Seitenadresse auf den Namen UBÜ Maps umstellen (alte Adresse leitet weiter).
- Stand: offen

### Naturdenkmale und geschützte Landschaftsbestandteile
- Modus: Karten (Gruppe Natur)
- Einzelbäume, Alleen, Hecken am Baufeld (§§ 28, 29 BNatSchG), aus den Diensten der Länder.
- Stand: umgesetzt mit Version 2026-12-12 h (Naturdenkmale BY, BE, HH, NI, SH; Landschaftsbestandteile BY, BE, NI, SH)

### Kompensationsflächen und Ökokonten
- Modus: Karten (Gruppe Natur)
- Bestehende Ausgleichsflächen erkennen und Eingriffe vermeiden, Bezug zum LBP (Kompensationsverzeichnis, § 17 Abs. 6 BNatSchG), wo die Länder sie veröffentlichen (z. B. BB, NW, SH).
- Stand: umgesetzt mit Version 2026-12-12 h (BE, BB, HB, HH)

### Risikogebiete und Hochwasserentstehungsgebiete
- Modus: Karten (Gruppe Wasser)
- Risikogebiete außerhalb von Überschwemmungsgebieten (§ 78b WHG) und Hochwasserentstehungsgebiete (§ 78d WHG), wichtig für Lagerflächen und wassergefährdende Stoffe. Niedersachsen bietet die Risikogebiete im schon eingebundenen Dienst an.
- Stand: offen

### Schutz- und Bannwald
- Modus: Karten (neue Gruppe Wald)
- Schutz-, Bann- und Erholungswald (§ 12 BWaldG, Landeswaldgesetze) für Rodung und Zuwegung, aus den Waldfunktionskarten der Länder.
- Stand: offen

### Wasserkörper nach Wasserrahmenrichtlinie
- Modus: Karten (Gruppe Wasser)
- Oberflächen- und Grundwasserkörper für das Verschlechterungsverbot (§ 27 WHG); die BfG bietet sie bundesweit an (AM.WaterBodyForWFD).
- Stand: offen

### Wasserschutzzonen als eigene Ebenen
- Modus: Karten (Gruppe Wasser)
- Zone I, II und III einzeln schaltbar und in einheitlichen Farben. Die WMS der Länder liefern alle Zonen in einer Ebene (Stand 2026-12-09), deshalb nur über WFS mit Freigabe für den Browser und selbst gezeichnet; geht nur für einzelne Länder und lädt deutlich mehr Daten.
- Stand: offen (Klick mit Zone, Verordnung und Behörde seit Version 2026-12-09 zc)

### Biotopverbund
- Modus: Karten (Gruppe Natur)
- Flächen und Korridore des Biotopverbunds (§ 21 BNatSchG), wo die Länder sie anbieten.
- Stand: offen

### Lärmkarten als Vorbelastung
- Modus: Karten, Lärmmessung
- Lärmkarten nach der Umgebungslärmrichtlinie (§ 47c BImSchG) zeigen die Vorbelastung an Straßen, Schienen und in Ballungsräumen.
- Stand: offen

### Weiches Zoomen am PC (Zoom-Animation)
- Modus: alle
- Mausrad und Doppelklick sollen weich gleiten wie bei Google Maps, statt zu springen. Dafür `zoomAnimation` einschalten; Plan, Passpunkte und Lärmpunkte müssen der Animation folgen.
- Stand: offen (Schritt B aus dem Vorschlag „flüssiger zoomen“; Schritt A ist seit Version 2026-12-09 z umgesetzt)

### TK25-Quadranten und Verwaltungsgrenzen
- Modus: Karten (neue Gruppe „Raster und Grenzen“)
- Raster der TK25-Blätter und Quadranten (MTB-Q) mit Nummer beim Klick, für Artabfragen zur saP (§ 44 BNatSchG); Fundortkataster und Artenlisten der Länder sind meist nach MTB bzw. Quadrant geordnet. Wird in der App berechnet, braucht keinen Dienst.
- Verwaltungsgrenzen (Gemeinde, Landkreis; BKG VG250) mit den zuständigen Behörden beim Klick (UNB, UWB, Bodenschutzbehörde; Zuständigkeit nach Landesrecht, z. B. Art. 43 BayNatSchG).
- Stand: offen

### Verbreitung der FFH-Arten
- Modus: Karten (Gruppe Natur)
- Verbreitungskarten der Anhang-IV-Arten aus dem Nationalen FFH-Bericht (BfN, 10-km-Raster) für die Vorprüfung, welche Arten zu erwarten sind (§§ 44, 45 Abs. 7 BNatSchG). Ob ein freier WMS da ist, prüft die Action.
- Stand: offen

### Boden und Grundwasser für die Baubegleitung
- Modus: Karten (Gruppe Boden)
- Moorböden (Moorbodenkulisse des Thünen-Instituts), Verdichtungsempfindlichkeit und Erosionsgefährdung (Länder) für Bodenschutzkonzept und Baustraßen (§§ 4, 7 BBodSchG, § 202 BauGB, DIN 19639).
- Hydrogeologische Übersichtskarte HÜK250 (BGR) und Grundwasserflurabstand (Länder) für Wasserhaltung und Grundwasserabsenkung (§§ 8, 9 Abs. 2 Nr. 1 WHG).
- Stand: offen

### Ebenen-Paket für QGIS
- Modus: alle
- Die Action erzeugt aus `dienste/` Ebenen-Dateien (`.qlr`) für Luftbild, Flurstücke und Schutzgebiete je Gruppe und ein GeoPackage mit Bahnkilometern und Gleisen, zum Hineinziehen in QGIS. Kein Ersatz der App: QGIS ist für die seltene Nutzung zu schwer zu lernen (Grund für UBÜ Maps).
- Stand: offen

### Übungsplan
- Modus: Georeferenzierung
- Kleiner Beispielplan mit Lösung, um nach langer Pause in zwei Minuten zu üben, ohne ein echtes Projekt zu verändern.
- Stand: offen

### „Was ist neu“ nach einem Update
- Modus: alle
- Kurzes Fenster mit höchstens drei Punkten, damit verschobene Funktionen nicht gesucht werden müssen.
- Stand: offen

### Sicherungs-Erinnerung
- Modus: alle
- Deutlicher Hinweis, wenn ein Projekt älter als einige Tage und nie als Datei gesichert ist.
- Stand: offen

### GeoPDF-Export für Onsite
- Modus: Georeferenzierung
- Das Karten-Menü von Onsite nimmt neben GeoTIFF auch GeoPDF. Ein GeoPDF-Export wäre handlicher (kleiner, druckbar) als das GeoTIFF.
- Stand: beschlossen, Fahrplan Schritt 16 in `KONZEPT.md`

### Schutzgebiete als Kacheln aus Download-Diensten
- Modus: Karten
- Wo ein Land keinen nutzbaren WMS hat oder den Browser sperrt, die Flächen aus dem INSPIRE-Download (ATOM/WFS) monatlich per Action holen und als Kacheln ins Repo legen (wie Bahn-km). Karte, Klick und Steckbrief gehen dann ohne fremden Dienst. Lizenz je Land prüfen (meist dl-de/by-2-0). Die Action „Kartendienste prüfen“ listet die Download-Adressen je Lücke.
- Stand: beschlossen, Umsetzung nach Auswertung der Download-Adressen

### Onsite ansehen und UBÜ Maps darauf abstimmen
- Modus: alle
- Claude sieht sich Onsite im Browser an (Desktop-App am PC oder per Remote Control verbunden), nur lesend, am besten in einem Test- oder Beispielprojekt. Ergebnis: Vergleich „Onsite kann – UBÜ Maps kann – Lücken und Überschneidungen“ und Vorschläge, was UBÜ Maps nicht doppelt bauen muss und wo Übergaben fehlen (z. B. GeoTIFF/GeoPDF, Standpunkte, Steckbrief). Vorher klären: Nutzungsbedingungen von Onsite, welche Projektdaten sichtbar werden. Ersatz ohne Verbindung: Bildschirmfotos der wichtigsten Ansichten oder ein Export.
- Stand: offen, Idee vom 2026-12-12

### Gewässer und Gewässerkilometer als Ebene
- Modus: alle (Feld „Karte“, wie Straßen und Bahn)
- Bundesweites Gewässernetz der BfG über jeder Grundkarte, Klick mit Gewässername; dazu die Gewässerstationierung der Länder (Gewässer-km) als eigener Haken wie die Bahnkilometer, für Ortsangaben im UBB-Bericht.
- Stand: umgesetzt mit Version 2026-12-12 j (BfG-Gewässernetz, WSV-Kilometer und -Namen, Hamburg-Stationierung); Gewässer-km weiterer Länder offen, Kandidaten im Bericht der Action (z. B. Brandenburg `gewnet`)
