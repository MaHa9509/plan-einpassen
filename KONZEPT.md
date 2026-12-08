# UBÜ Maps – Konzept und Regeln (Entwurf)

Ziel: **UBÜ Maps**, ein Kartenprogramm für die UBB-Praxis. Man wählt oben die Aufgabe (Modus) und arbeitet sie ab.
Einfach und intuitiv, ausdrücklich **kein QGIS-Ersatz**.

## Entscheidungen

| Thema | Entscheidung |
|---|---|
| Name | **UBÜ Maps** |
| Repository | `plan-einpassen` wird ausgebaut (Actions, Bahndaten, Landesdienste, Grenzen bleiben) und später in `ubue-maps` umbenannt |
| Bibliotheken | Leaflet, proj4 und pdf.js lokal unter `vendor/` statt von cdnjs |
| Umschalter | Reiter in der Kopfleiste; am Handy als Auswahl in der unteren Leiste |
| Erste Modi | Georeferenzierung (bisher „Plan einpassen“), Lärmmessung |
| Spätere Modi | Schutzgebiete anzeigen (siehe unten) |
| Screenshots für Abgaben | kommt später als eigenes Tool |
| Alte Tools | Werden nach Fertigstellung abgeschaltet (vorher Datenübernahme sicherstellen) |

## Regeln

1. **Eine Aufgabe ist ein Modus.** Ein neuer Modus braucht einen klaren Arbeitsauftrag mit einem Ergebnis (z. B. „Lageplan für das Lärmprotokoll“).
   Allgemeine GIS-Funktionen kommen nicht hinein: keine Attributtabellen, keine Stil-Editoren und keine frei wählbaren Koordinatensysteme.
2. **Jeder Modus bringt nur mit, was seine Aufgabe braucht.**
   - Nummerierte Schritte gibt es nur in der **Georeferenzierung**.
   - Das A4-Blatt (Legende, Nordpfeil, Maßstab, Bildexport) gibt es nur in der **Lärmmessung**.
   - Andere Modi zeigen nur ihre Werkzeuge. Jede Einstellung hat eine sinnvolle Voreinstellung.
3. **Gemeinsame Grundfunktionen, einmal gebaut.** Das sind Karte, Ebenen-Feld „🗂 Karte“, Ortssuche und die Projektdatei.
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
2. **Gerüst bauen.** Dazu gehören die Reiterleiste, die Modus-Schnittstelle, das Laden von `modi/*.js` und Leaflet unter `vendor/`.
   „Plan einpassen“ wird als Modus **Georeferenzierung** herausgelöst und behält seine nummerierten Schritte.
3. **Lärmmessung übernehmen** als `modi/laerm.js`:
   - Datenformat v2 einschließlich `migrate()` übernehmen
   - JSON-Projekte des alten Tools lassen sich laden
   - Die Autospeicherung des alten Tools (gleiche Adresse `maha9509.github.io`, also derselbe Browser-Speicher) wird beim ersten Start automatisch übernommen
4. **Gemeinsame Projektdatei** für alle Modi, danach testen (Handy und PC).
5. **Alte Tools abschalten.**
   - Das Lärm-Tool zeigt zuerst eine Weiterleitung auf den neuen Modus. Das Repo wird danach archiviert, nicht gelöscht.
   - Das Repo wird in `ubue-maps` umbenannt. Dann ändert sich die Pages-Adresse, also Lesezeichen erneuern.
6. **Weitere Modi:** Schutzgebiete anzeigen.

## Modus „Schutzgebiete“ (Planung, nur Anzeige)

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
Die Gebiete werden nur angezeigt, jede Kategorie lässt sich ein- und ausschalten. Ein Klick zeigt Name, Kategorie und Quelle des Gebiets.

## Entwicklungsregeln (Entwurf, übernommen aus der Kochhelfer-App)

Angepasst an UBÜ Maps: kein Build, reines JavaScript, GitHub Pages. Was sich prüfen lässt, prüft eine Action bei jedem Pull Request. Der PR wird dann rot, statt nur eine Warnung zu zeigen.

### Größe und Aufbau
1. **Dateien höchstens 300 Zeilen** (`.js`, `.html`, `.css`, `.py`). Größere Teile kommen in eigene Dateien oder Unterordner.
   - Heutige Ausreißer stehen mit ihrer Länge als Deckel in einer Liste. Der Deckel darf nur sinken, nie steigen.
   - Wird eine Datei aufgeteilt, fliegt sie aus der Liste. Die Prüfung meldet veraltete Einträge.
   - Heute über dem Deckel: `index.html` mit 1840 Zeilen.
   - Ausgenommen sind reine Daten (`dienste/laender.js`, `bahnkm/`, `bahngleise/`, `grenzen/`) und `vendor/`.
2. **Startgröße höchstens 250 KB gepackt (gzip).** Gezählt wird alles, was beim Öffnen sofort geladen wird: HTML, eigene Skripte, Leaflet, proj4. Kartenkacheln und Daten zählen nicht.
   - Stand heute: etwa 210 KB, davon pdf.js 89 KB.
3. **Selten Gebrauchtes wird erst bei Bedarf geladen.** Dazu gehören pdf.js (erst beim Öffnen eines PDF) und jeder Modus (erst beim ersten Wechsel in den Modus).
4. **Aufbau der Dateien:**
   - `index.html`: nur das Gerüst
   - `kern/`: Karte, Ebenen, Ortssuche, Projektdatei
   - `modi/<name>/`: ein Ordner je Modus
   - `lib/`: Rechenlogik ohne Oberfläche
   - `vendor/`: fremde Bibliotheken
   - Wiederkehrende Oberflächenteile werden einmal als Baustein gebaut.
5. **Datendateien der Actions:** eine Kachel höchstens 1 MB (heute höchstens 0,55 MB). Ein Ordner wird größer als 100 MB → Rückfrage, z. B. stärker vereinfachen.

### Abhängigkeiten und Sicherheit
6. **Fremde Bibliotheken nur lokal unter `vendor/`.** Mit Versionsnummer im Ordnernamen und Lizenzdatei, ohne CDN. Neue Bibliotheken nur nach Rückfrage.
7. **Dependabot monatlich für die GitHub-Actions.** Updates von `vendor/` prüft die Aufräum-Runde von Hand.
8. **Keine Schlüssel oder Zugangsdaten im Repo.** Dienste, die eine Anmeldung brauchen, kommen nicht in `dienste/`.

### Qualität
9. **Automatische Prüfung bei jedem PR** (`.github/workflows/pruefen.yml`, nur Python- und Node-Bordmittel):
   - Syntax aller Skripte prüfen (`node --check`)
   - `dienste/*.js` muss gültiges JSON enthalten
   - Dateigröße und Startgröße einhalten
   - Tests laufen lassen
   - die Versionsangabe in `index.html` wurde hochgezählt, wenn `index.html` geändert wurde
10. **Rechenlogik immer mit Tests**, z. B. Entfernungskorrektur, energetische Summe, Koordinatenumrechnung, Bahn-km.
    - Die Logik liegt in `lib/` als reine Funktionen.
    - Tests laufen mit `node --test` ohne Pakete.
11. **Kein ungenutzter Code.** Die Prüfung meldet Funktionen, die nirgends aufgerufen werden.
12. **Aufräum-Runde bei jeder 10. Version:**
    - mindestens eine Datei unter den Deckel bringen
    - ungenutzte Funktionen entfernen
    - `vendor/` auf neue Versionen prüfen
    - Selten Gebrauchtes mit Vorschlag zur Entscheidung vorlegen: entfernen, ins ⋯ verschieben oder behalten

### Oberfläche (aus den Gestaltungsregeln der Kochhelfer-App)
13. **Karte vor Werkzeugen.** Die Karte bekommt den meisten Platz. Werkzeuge stehen am Rand, in Fenstern oder im ⋯-Menü.
14. **Eine Hauptaktion je Ansicht** als farbiger Knopf. Alles andere ist ein Randknopf, ein Symbol oder steht im ⋯.
15. **Seltenes einklappen und nichts doppelt zeigen.** Eine Aufgabe hat genau einen Weg.
16. **Neues startet unauffällig.** Eine neue Funktion kommt zuerst ins ⋯ oder in ein vorhandenes Fenster. Sichtbar auf der Oberfläche erst nach Rückfrage.
17. **Einer rein, einer raus.** Kommt etwas sichtbar dazu, wird im selben Schritt geprüft, was dafür ins ⋯ wandert.
18. **Guter Standard statt Schalter.** Ein neuer Schalter nur, wenn es keine Voreinstellung gibt, die für fast alle passt.
19. **Nur zeigen, wenn es passt.** Ein Beispiel: ALKIS-Knopf erst ab der Zoomstufe, in der Flurstücke sichtbar sind.
20. **Feste Bedeutung der Farben.** Eine Farbe für Aktion, eine für Achtung, eine für Fehler oder Überschreitung. Keine neuen Knopfarten.
21. **Handy mitdenken:**
    - Tippflächen mindestens 44 px
    - Bedienung mit einer Hand
    - große Systemschrift darf nichts zerschießen
    - Handy und PC bei jeder Änderung prüfen
22. **Platz-Check in jedem Vorschlag:** Wo erscheint es? Was steht dort schon? Was weicht?

### Arbeitsweise
23. **Erst ein Vorschlag, dann umsetzen.** Vor jeder Änderung beschreiben, was geändert wird und wie. Bei mehreren Wegen gibt es eine Empfehlung. Umgesetzt wird erst nach Bestätigung.
24. **Fragen über das Auswahlfenster**, mit Empfehlung zuerst.
25. **Nie selbst mergen.** Den PR-Link schicken, gemergt wird von Hand.
26. **Entscheidungen festhalten** in `docs/entscheidungen/` (je Modus eine Datei plus `technik.md` und `gestaltung.md`). Den aktuellen Stand ändern, nicht nur anhängen. `CLAUDE.md` bleibt eine kurze Zusammenfassung.

## Offene Punkte

- Entwicklungsregeln bestätigen. Danach kommen sie in `CLAUDE.md` und `docs/entscheidungen/`, und die Prüf-Action wird gebaut.
