# Kartenprogramm – Konzept und Regeln (Entwurf)

Ziel: Ein Kartenprogramm für die UBB-Praxis. Man wählt oben die Aufgabe (Modus) und arbeitet sie in wenigen Schritten ab.
Einfach und intuitiv, ausdrücklich **kein QGIS-Ersatz**.

## Entscheidungen

| Thema | Entscheidung |
|---|---|
| Repository | `plan-einpassen` wird ausgebaut (Actions, Bahndaten, Landesdienste, Grenzen bleiben) |
| Umschalter | Reiter in der Kopfleiste; am Handy als Auswahl in der unteren Leiste |
| Erste Modi | Plan einpassen, Lärmmessung |
| Spätere Modi | Schutzgebiete abfragen; Screenshots für Abgaben (Beispiel folgt) |
| Alte Tools | Werden nach Fertigstellung abgeschaltet (vorher Datenübernahme sicherstellen) |

## Regeln

1. **Eine Aufgabe ist ein Modus.** Ein neuer Modus braucht einen klaren Arbeitsauftrag mit einem Ergebnis (z. B. „Lageplan für das Lärmprotokoll“).
   Allgemeine GIS-Funktionen kommen nicht hinein: keine Attributtabellen, keine Stil-Editoren und keine frei wählbaren Koordinatensysteme.
2. **Höchstens 5 Schritte je Modus.** Die Schritte sind nummeriert und aufklappbar, mit ✓ wenn erledigt. Jede Einstellung hat eine sinnvolle Voreinstellung.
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
6. **Weitere Modi:** Schutzgebiete abfragen, Screenshots für Abgaben.

## Offene Punkte

- Name des Programms (für Kopfzeile und ggf. neuen Repo-Namen).
- Leaflet aus `vendor/` (lokal, wie im Lärm-Tool) statt von cdnjs: macht unabhängiger von fremden Servern. Vorschlag: auf `vendor/` umstellen.
- Beispiel für „Screenshots für Abgaben“ (Format, Stempel/Kopf, Maßstab, Dateiname).
- Schutzgebiete: welche Kategorien (Natura 2000, NSG, LSG, Biotope, WSG, ÜSG) und ob nur Anzeige oder auch Liste/Abstand.
