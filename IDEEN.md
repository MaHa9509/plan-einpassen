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

### Denkmale der Länder
- Modus: Karten (Gruppe Denkmal)
- Bau- und Bodendenkmale als Kartenebene, wo die Länder sie öffentlich anbieten. Bisher steht dort nur ein fester Hinweis.
- Stand: offen

### Gemeinsame Projektdatei
- Modus: alle
- Eine Datei je Bauvorhaben mit Plan und Passpunkten, Lärm-Messpunkten und gewählten Schutzgebieten, die alle Modi öffnen (Schritt 4 in `KONZEPT.md`).
- Stand: begonnen (Projekte mit mehreren Plänen seit Version 2026-12-09 ze; Standpunkte, Lärm und Schutzgebietswahl offen)

### Luftbilder Baden-Württemberg und Sachsen reparieren
- Modus: Georeferenzierung, Karten
- Die amtlichen Luftbilder (DOP) von BW und SN sind laut „Kartendienste prüfen“ gestört; dort erscheint das Esri-Luftbild.
- Stand: offen

### Umbenennung in `ubue-maps`
- Modus: alle
- Repository und Seitenadresse auf den Namen UBÜ Maps umstellen (alte Adresse leitet weiter).
- Stand: offen

### Naturdenkmale und geschützte Landschaftsbestandteile
- Modus: Karten (Gruppe Natur)
- Einzelbäume, Alleen, Hecken am Baufeld (§§ 28, 29 BNatSchG), aus den Diensten der Länder.
- Stand: offen

### Kompensationsflächen und Ökokonten
- Modus: Karten (Gruppe Natur)
- Bestehende Ausgleichsflächen erkennen und Eingriffe vermeiden, Bezug zum LBP (Kompensationsverzeichnis, § 17 Abs. 6 BNatSchG), wo die Länder sie veröffentlichen (z. B. BB, NW, SH).
- Stand: offen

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
