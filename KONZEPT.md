# UBÜ Maps – Konzept und Regeln (Entwurf)

Ziel: **UBÜ Maps**, ein Kartenprogramm für die UBB-Praxis. Man wählt oben die Aufgabe (Modus) und arbeitet sie ab.
Einfach und intuitiv, ausdrücklich **kein QGIS-Ersatz**.

## Entscheidungen

| Thema | Entscheidung |
|---|---|
| Name | **UBÜ Maps** |
| Repository | `plan-einpassen` wird ausgebaut (Actions, Bahndaten, Landesdienste, Grenzen bleiben) |
| Bibliotheken | Leaflet, proj4 und pdf.js lokal unter `vendor/` statt von cdnjs |
| Umschalter | Reiter in der Kopfleiste; am Handy als Auswahl in der unteren Leiste |
| Erste Modi | Plan einpassen, Lärmmessung |
| Spätere Modi | Schutzgebiete abfragen (siehe unten) |
| Screenshots für Abgaben | kommt später als eigenes Tool |
| Alte Tools | Werden nach Fertigstellung abgeschaltet (vorher Datenübernahme sicherstellen) |

## Regeln

1. **Eine Aufgabe ist ein Modus.** Ein neuer Modus braucht einen klaren Arbeitsauftrag mit einem Ergebnis (z. B. „Lageplan für das Lärmprotokoll“).
   Allgemeine GIS-Funktionen kommen nicht hinein: keine Attributtabellen, keine Stil-Editoren und keine frei wählbaren Koordinatensysteme.
2. **Die Bedienung passt zur Aufgabe.** Nummerierte Schritte gibt es nur dort, wo ein fester Ablauf nötig ist (Lärmmessung).
   Andere Modi zeigen nur die Werkzeuge, die sie brauchen. Jede Einstellung hat eine sinnvolle Voreinstellung.
3. **Gemeinsame Grundfunktionen, einmal gebaut.** Das sind Karte, Ebenen-Feld „🗂 Karte“, Ortssuche, Blattrahmen A4 (Legende, Nordpfeil, Maßstab, Quellen), Bild- und PDF-Export und die Projektdatei.
   Kein Modus baut sich eine eigene Version davon.
4. **Beim Wechsel geht nichts verloren.** Ort, Ausschnitt und Kartenebenen bleiben erhalten, ebenso die Daten jedes Modus.
   Eine Projektdatei (JSON) enthält alle Modi, und ältere Dateien beider Tools lassen sich weiter laden.
5. **Jeder Modus in einer eigenen Datei** (`modi/<name>.js`) mit fester Schnittstelle:
   `id, titel, symbol, schritte, start(karte), ende(), speichern() → Daten, laden(Daten), legende()`.
   Ein Modus greift nur über diese Schnittstelle und die gemeinsamen Funktionen auf das Programm zu.
6. **Handy und PC** werden bei jeder Änderung geprüft.
7. **Neue Einstellungen nur, wenn sie wirklich gebraucht werden.** Wer eine Option hinzufügt, prüft zuerst, ob sich eine bestehende entfernen lässt.
8. **Rechtliche und fachliche Grundlagen** (z. B. AVV Baulärm) stehen mit Fundstelle in der Oberfläche oder im README.

## Vorgehen

1. **Konzept festlegen.** Diese Datei abstimmen und ins Repo übernehmen.
2. **Gerüst bauen.** Dazu gehören die Reiterleiste, die Modus-Schnittstelle und das Laden von `modi/*.js`.
   „Plan einpassen“ wird als erster Modus herausgelöst. Verhalten und Adresse bleiben gleich.
3. **Lärmmessung übernehmen** als `modi/laerm.js`:
   - Datenformat v2 einschließlich `migrate()` übernehmen
   - JSON-Projekte des alten Tools lassen sich laden
   - Die Autospeicherung des alten Tools (gleiche Adresse `maha9509.github.io`, also derselbe Browser-Speicher) wird beim ersten Start automatisch übernommen
4. **Gemeinsamer Export und Projektdatei.** Der Blattrahmen und der PNG-Export aus dem Lärm-Tool werden die Grundlage für alle Modi. Danach testen.
5. **Alte Tools abschalten.**
   - Das Lärm-Tool zeigt zuerst eine Weiterleitung auf den neuen Modus. Das Repo wird danach archiviert, nicht gelöscht.
   - Optional wird das Repo umbenannt. Dann ändert sich die Pages-Adresse.
6. **Weitere Modi:** Schutzgebiete abfragen.

## Modus „Schutzgebiete“ (Planung)

Alle Kategorien, die in der ökologischen Baubegleitung vorkommen. Bundesweite Daten über das BfN, sonst über Landesdienste.
Diese Landesdienste stehen wie die Luftbilder in `dienste/` und werden monatlich von der Action geprüft.

| Kategorie | Rechtsgrundlage | Quelle |
|---|---|---|
| FFH-Gebiete, Vogelschutzgebiete (Natura 2000) | §§ 31–36 BNatSchG | BfN (bundesweit) |
| Naturschutzgebiete | § 23 BNatSchG | BfN / Länder |
| Nationalparke, Nationale Naturmonumente | § 24 BNatSchG | BfN |
| Biosphärenreservate | § 25 BNatSchG | BfN |
| Landschaftsschutzgebiete | § 26 BNatSchG | BfN / Länder |
| Naturparke | § 27 BNatSchG | BfN |
| Naturdenkmale, geschützte Landschaftsbestandteile | §§ 28, 29 BNatSchG | Länder/Kreise (lückenhaft) |
| Gesetzlich geschützte Biotope | § 30 BNatSchG i. V. m. Landesrecht (z. B. § 33 NatSchG BW, Art. 23 BayNatSchG) | Länder (Biotopkartierung) |
| Wasserschutzgebiete, Heilquellenschutzgebiete | §§ 51, 53 WHG | Länder |
| Überschwemmungsgebiete (festgesetzt/vorläufig) | §§ 76, 78 WHG | Länder |
| Schutz- und Bannwald | Landeswaldgesetze (z. B. § 12 BayWaldG) | Länder (soweit veröffentlicht) |
| Bodendenkmale | Denkmalschutzgesetze der Länder | Länder (oft nicht öffentlich) |

Hinweis: Altlasten-/Bodenschutzkataster (§ 11 BBodSchG i. V. m. Landesrecht) sind meist nicht öffentlich und deshalb nicht vorgesehen.
Noch zu klären: nur Anzeige oder zusätzlich eine Liste mit Abständen zur Baustelle.

## Offene Punkte

- Bleiben die nummerierten Schritte in „Plan einpassen“ erhalten, oder wird der Modus auf die Werkzeuge reduziert?
- Repo später in `ubue-maps` umbenennen? Dann ändert sich die Pages-Adresse.
- Schutzgebiete: nur Anzeige oder zusätzlich eine Liste mit Abständen.
