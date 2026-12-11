# Gestaltungsregeln (Oberfläche)

Beschlossen am 2026-12-08, nach Vorbild der Gestaltungsregeln der Kochhelfer-App.

1. **Karte vor Werkzeugen.** Die Karte bekommt den meisten Platz. Werkzeuge stehen am Rand, in Fenstern oder im ⋯-Menü.
2. **Eine Hauptaktion je Ansicht** als farbiger Knopf. Alles andere ist ein Randknopf, ein Symbol oder steht im ⋯.
3. **Seltenes einklappen und nichts doppelt zeigen.** Eine Aufgabe hat genau einen Weg.
4. **Neues startet unauffällig.** Eine neue Funktion kommt zuerst ins ⋯ oder in ein vorhandenes Fenster. Sichtbar auf der Oberfläche erst nach Rückfrage.
5. **Einer rein, einer raus.** Kommt etwas sichtbar dazu, wird im selben Schritt geprüft, was dafür ins ⋯ wandert.
6. **Guter Standard statt Schalter.** Ein neuer Schalter nur, wenn es keine Voreinstellung gibt, die für fast alle passt.
7. **Nur zeigen, wenn es passt.** Ein Beispiel: ALKIS-Knopf erst ab der Zoomstufe, in der Flurstücke sichtbar sind.
8. **Feste Bedeutung der Farben.** Eine Farbe für Aktion, eine für Achtung, eine für Fehler oder Überschreitung, ein dunkleres Grün für das aktive Werkzeug. Keine neuen Knopfarten. Werte und Regeln: `design.md`.
9. **Handy mitdenken:**
    - Tippflächen mindestens 44 px
    - Bedienung mit einer Hand
    - große Systemschrift darf nichts zerschießen (Schrift in rem, Test mit 150 %, siehe `design.md`)
    - Handy und PC bei jeder Änderung prüfen
10. **Platz-Check in jedem Vorschlag:** Wo erscheint es? Was steht dort schon? Was weicht?
11. **Ergänzung zum Onsite-Tool.** Protokolle entstehen im Onsite-Tool des Teams. Ergebnisse (Bahn-km, Koordinaten, Schutzgebiete) bekommen deshalb „Angaben kopieren“ mit einer Zeile, die sich ins Protokoll einfügen lässt.

## Modi
- **Geführt oder Experte (Georeferenzierung, seit Version 2026-12-11 a):** Grund ist die seltene Nutzung: Die App soll nach langer Pause ohne Einarbeitung bedienbar sein.
  - Geführt (Standard): Hinweis „Als Nächstes“ mit einem Knopf als Hauptaktion (PC unter der Werkzeugleiste, Handy über der unteren Leiste; ausgeblendet, solange Passpunkte gesetzt werden oder der Schritt „Speichern“ offen ist). Verfahren, Koordinatensystem und „Weitere Werkzeuge“ nur sichtbar, wenn sie von der Voreinstellung abweichen. Ampel vor dem Speichern (grün unter 1 m, gelb bis 3 m, rot ab 3 m mittlerer Abweichung, `lib/fuehrung.js`), bei Rot eine Rückfrage.
  - Experte (Schalter im Menü ⋯, gemerkt): keine Nummern, Häkchen und kein „Als Nächstes“, Gruppen frei aufklappbar und umbenannt (Lage und Form, Passpunkte, Export), alles sichtbar, Ampel nur als Hinweis.
- **Menü ⋯** (`kern/menue.js`) für Seltenes in allen Modi: am PC Knopf rechts im Titel, am Handy unten in der Liste des Modus-Knopfs. Einträge: Startseite, Expertenmodus (nur Georeferenzierung), Als App installieren (nur im Browser, nicht in der installierten App).
- Nummerierte Schritte gibt es nur in der **Georeferenzierung** (geführt), ebenso Plan, entzerrtes Bild, Passpunkte und den Dialog „Kartenausschnitt wählen“ (beim Wechsel ausgeblendet, nicht verworfen). Im Modus Karten stehen im Feld „Karte“ unter „Eigene Pläne“ der Plan in Bearbeitung und die Pläne des gewählten Projekts, je einzeln schaltbar, unter den Schutzgebieten, ohne Passpunkte; zu Beginn aus.
- Projekte liegen im Browser (dauerhafter Speicher wird angefragt). Ein farbiger Hinweis über dem Sichern zeigt, ob das Projekt seit dem letzten Sichern als Datei geändert wurde. „An Passpunkte ausrichten“ steht in „Feinjustieren“ über „Alle Passpunkte löschen“ und erscheint erst ab 2 Punkten.
- Projekte (Pläne eines Bauvorhabens): Wahl und Liste in Schritt „Plan laden“, „Im Projekt ablegen“ ersetzt in „Speichern“ den früheren Knopf „Projekt speichern“ (einer rein, einer raus). Am Handy öffnet „Plan“ ohne Projekte gleich die Dateiwahl, mit Projekten das Blatt „Plan laden“.
- Das A4-Blatt (Legende, Nordpfeil, Maßstab, Bildexport) gibt es nur in der **Lärmmessung**.
- Der Modus **Karten** hat keine Schritte: Ortssuche, Prüfen, Schutzgebiete, Messen und Standpunkte, Speichern und das Feld „Karte“ mit allen Grundkarten und Ebenen (seit Version 2026-12-11 t zu Beginn zu: Karte vor Werkzeugen).
  - Seitenfeld (seit Version 2026-12-11 t): „Ort finden“ steht immer offen, darunter aufklappbare Abschnitte, immer nur einer offen (Klick auf die Überschrift, Zustand in `ubue_ka_auf`, zu Beginn „Prüfen“). Grund: das Seitenfeld war zu lang, die Aufgabe „prüfen“ lag versteckt unter Links.
  - Abschnitt „Prüfen“ (`modi/karten/pruefen.js`) mit der Hauptaktion „Baufeld prüfen“ (Fläche zeichnen, Puffer schon beim Zeichnen wählen, der Knopf „Fertig“ heißt dann „Prüfen“ und startet die Betroffenheit), daneben „Stelle prüfen“ (Steckbrief per Klick) und „Hier prüfen“ (Steckbrief am GPS-Standort). Der Link „Steckbrief für eine Stelle“ unter den Gebieten ist entfallen.
  - Handy im Modus Karten (seit Version 2026-12-11 u): ohne +/− (Zoom mit zwei Fingern), GPS-Knopf unten rechts über ©, Meldungen unten über der Leiste (beim Zeichnen oben, weil die Messleiste unten steht). Die Version steht nicht mehr im Blattkopf, sondern am Ende der Liste des Modus-Knopfs.
  - Gruppen der Schutzgebiete als Reiter statt aufklappbarer Blöcke, Zahl der eingeschalteten am Reiter; je Kategorie eine Zeile, Rechtsgrundlage und Abdeckung nur bei eingeschalteten; „Alle ausschalten“.
  - GPS-Standort als Knopf unter +/− (nur im Modus Karten); Messen und Standpunkte im Seitenfeld unter den Schutzgebieten (Handy: im Blatt „Prüfen“ unter den Prüf-Knöpfen). Das laufende Werkzeug zeigt seine Leiste über der Karte (PC oben, Handy unten über der Leiste) mit Ergebnis, „Zurück“ und „Fertig“; solange es läuft, ruhen Gleis-Info und Schutzgebiets-Klick.
  - Schutzgebiete und Restriktionen stehen im Seitenfeld unter der Suche (Handy: „Gebiete“ in der unteren Leiste, Reihenfolge Ort, Prüfen, Gebiete, Karte, Sichern), nicht im Feld „🗂 Karte“: das bleibt für alle Modi gleich.
  - Länder-Kategorien (WSG, ÜSG, § 30-Biotope; Bau- und Bodendenkmale in der Gruppe Denkmal, dazu ein Link zur Denkmalliste des Landes in der Kartenmitte, wo eingetragen) stehen in derselben Gruppe wie die Bundesdaten, mit „x von 16 Ländern“; ohne Dienst nicht schaltbar.
  - „Was geht in welchem Bundesland“: Link unter den Gruppen der Schutzgebiete, nur im Modus Karten. Das Fenster zeigt den Stand der letzten Prüfung (Land × Luftbild, Flurstücke und je eine Spalte für jede Länderkategorie aus `dienste/schutz_laender.js`, darüber die bundesweiten Dienste; am Handy waagerecht scrollbar) und hat den Live-Test von Luftbild und Flurstücken übernommen. Der frühere Link „Kartendienste aller Länder testen“ in Schritt 1 der Georeferenzierung ist entfallen.
  - Steckbrief für eine Stelle (seit Version 2026-12-11 c, `modi/karten/steckbrief.js`, `lib/steckbrief.js`): Link unter „Was geht in welchem Bundesland“, dann Stelle anklicken (Klicks gehören solange dem Steckbrief), oder Knopf im Fenster „Gebiete hier“. Fenster mit allen Kategorien (betroffen oben, farbig; nicht geprüft kursiv), Hauptaktion „Kopieren für den Bericht“ (HTML-Tabelle und Text), daneben „Drucken, PDF“. Am Handy je Kategorie ein Block, die Quelle nur in Kopie und Druck. Abfrage mit mindestens Zoomstufe 16, damit die Toleranz klein bleibt.
  - Topografisch amtlich und Historisch (seit Version 2026-12-11 s): zwei Grundkarten-Kacheln (Raster 3 × 3) nach dem Muster „Luftbild amtlich“ (alle Länder, an den Grenzen zugeschnitten, Lückenfüller TopPlus bzw. TopPlus grau, damit Lücken sichtbar bleiben). Der Stand der historischen Karte ist eine Auswahl unter dem Raster, sichtbar nur bei „Historisch“, statt einer dritten Kachel. Nicht in der Georeferenzierung (nicht lagegleich genug für Passpunkte).
  - Wetter (seit Version 2026-12-11 q, `kern/wetter.js`): Unwetterwarnungen und Niederschlagsradar des DWD als zwei Schalter im Feld „Karte“ unter „Über jeder Grundkarte einblenden“ (kein neuer Knopf), nicht in der Georeferenzierung (`kern/kartenwahl.js`). Kein Speichern über die Sitzung hinaus, weil Wetter nur aktuell zählt.
  - Betroffenheit einer Fläche (seit Version 2026-12-11 o, `modi/karten/betroffen.js`, `lib/betroffen.js`): Einstieg über „Baufeld prüfen“ (seit t); bei einer gemessenen Fläche erscheinen Puffer-Auswahl und Knopf „Betroffenheit“ in der Messleiste nach „Fertig“. Ergebnis im Steckbrief-Fenster mit der Stufe „im Puffer“ zwischen „im Baufeld“ und „nicht geprüft“. Technik: je Kategorie ein Kartenbild (längere Seite 512 Bildpunkte) auswerten statt Rasterpunkte abzufragen, weil das genauer ist und weniger Anfragen braucht; Bildpunkte am Rand der Fläche (bis 1,5 Bildpunkte) zählen nicht als im Baufeld (Randlinien des Nachbargebiets), ein fast ganz deckendes Bild gilt als nicht auswertbar.
  - „Ausschnitt speichern“ am Ende des Seitenfelds (Handy: „Sichern“): Bild wie am Bildschirm, kein eigenes Blatt mit festem Maßstab.
  - Aufklappbare Gruppen Natur, Wasser, Boden, Denkmal (Natur offen, Zahl der eingeschalteten an der Gruppe). Was es nicht als Karte gibt (Altlasten, Kampfmittel, Denkmale, Gewässerrandstreifen), steht als fester Hinweis in der Gruppe.
  - Je Kategorie ein Schalter mit Legendenbild und Rechtsgrundlage; Start mit FFH, Vogelschutz und NSG. Klick zeigt die Gebiete an der Stelle (bei Wasserschutzgebieten mit Zone), die Gleis-Info hat Vorrang.
  - Länderkategorien: kleine Legende des Landes in der Kartenmitte, eingeschaltet die ganze Legende darunter. Fehlt ein Landesdienst, springt der BfG-Dienst ein (zugeschnitten, als Quelle genannt).
- Andere Modi zeigen nur ihre Werkzeuge.
- Umschalten: am PC Reiter unter dem Titel, am Handy ein Knopf oben mittig in der Karte. Am PC steht das Symbol über dem Namen, damit mehrere Reiter in die Seitenleiste passen. Jeder Modus hat eine eigene Adresse (`#georef`, `#laerm`, `#karten`).
- Jeder Modus bietet nur die Karten an, die seine Aufgabe braucht (`karten` in `modusAnmelden`, `kern/kartenwahl.js`):
  - **Georeferenzierung:** amtliches Luftbild und Esri-Luftbild, basemap.de farbig und grau, Bahnstrecken, Bahnkilometer, Flurstücke. basemap.de kommt aus ALKIS/ATKIS und ist lagegleich mit den Flurstücken, als Passpunkte dienen Gebäude und Straßenkanten (grau, wenn der Plan halbdurchsichtig darüberliegt). OSM und TopPlus sind zu ungenau bzw. zu grob.
  - **Lärmmessung:** nur basemap.de farbig oder grau (Wahl im Seitenfeld), kein Knopf „Karte“, keine Ebenen.
  - **Karten:** alles.
  - Die Wahl des Nutzers geht dabei nicht verloren: Was ein Modus nicht anbietet, wird nur ausgeblendet und kommt im nächsten passenden Modus wieder.
- Das A4-Blatt hat eine feste Größe und wird aufs Fenster verkleinert, damit Bild und Ausdruck auf jedem Gerät gleich aussehen. Am Handy arbeitet man in der ganzen Karte und schaltet das Blatt mit „📄 Blatt“ ein.
