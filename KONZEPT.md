# UBÜ Maps – Konzept und Regeln (Entwurf)

Ziel: **UBÜ Maps**, ein Kartenprogramm für die UBB-Praxis. Man wählt oben die Aufgabe (Modus) und arbeitet sie ab.
Einfach und intuitiv, ausdrücklich **kein QGIS-Ersatz**.

## Entscheidungen

| Thema | Entscheidung |
|---|---|
| Name | **UBÜ Maps** |
| Repository | `plan-einpassen` wird ausgebaut (Actions, Bahndaten, Landesdienste, Grenzen bleiben) und später in `ubue-maps` umbenannt |
| Bibliotheken | Leaflet, proj4, pdf.js und Lucide-Symbole lokal unter `vendor/` statt von cdnjs |
| Umschalter | Reiter unter dem Titel; am Handy als Knopf oben in der Karte |
| Modi | Georeferenzierung (bisher „Plan einpassen“), Lärmmessung, Karten (alle Grundkarten und Ebenen, Schutzgebiete und Restriktionen) |
| Karten je Modus | Georeferenzierung Luftbild (amtlich, Esri), basemap.de farbig/grau, Flurstücke, Bahn; Lärmmessung nur basemap.de farbig/grau; alles andere im Modus Karten |
| Screenshots für Abgaben | kommt später als eigenes Tool |
| Protokolle | schreibt das Team im eigenen Onsite-Tool (mit KI in eine Vorlage). UBÜ Maps ergänzt es: Ort, Bahn-km, Koordinaten und Schutzgebiete finden und mit „Angaben kopieren“ übernehmen. Kein eigenes Begehungsprotokoll |
| Onsite-Karte | Das Karten-Menü von Onsite zeigt georeferenzierte Pläne auf der Baustelle; es nimmt GeoTIFF und GeoPDF. Die Georeferenzierung liefert dafür das GeoTIFF |
| Alte Tools | Das Lärm-Tool wurde nie genutzt: abschalten ohne Datenübernahme (Pages aus, Repo archivieren) |

## Regeln

1. **Eine Aufgabe ist ein Modus.** Ein neuer Modus braucht einen klaren Arbeitsauftrag mit einem Ergebnis (z. B. „Lageplan für das Lärmprotokoll“).
   Allgemeine GIS-Funktionen kommen nicht hinein: keine Attributtabellen, keine Stil-Editoren und keine frei wählbaren Koordinatensysteme.
2. **Jeder Modus bringt nur mit, was seine Aufgabe braucht.**
   - Nummerierte Schritte gibt es nur in der **Georeferenzierung**.
   - Das A4-Blatt (Legende, Nordpfeil, Maßstab, Bildexport) gibt es nur in der **Lärmmessung**.
   - Andere Modi zeigen nur ihre Werkzeuge. Jede Einstellung hat eine sinnvolle Voreinstellung.
3. **Gemeinsame Grundfunktionen, einmal gebaut.** Das sind Karte, Ebenen-Feld „Karte“, Ortssuche und die Projektdatei.
   Kein Modus baut sich eine eigene Version davon.
4. **Beim Wechsel geht nichts verloren.** Ort, Ausschnitt und Kartenebenen bleiben erhalten, ebenso die Daten jedes Modus.
   Eine Projektdatei (JSON) enthält alle Modi, und ältere Dateien beider Tools lassen sich weiter laden.
5. **Jeder Modus in einem eigenen Ordner** (`modi/<name>/`) mit fester Schnittstelle (`kern/modi.js`):
   `id, titel, symbol, start(), ende(), speichern() → Daten, laden(Daten)`, dazu `dateien` (erst beim ersten Öffnen laden) und `datei(f)` (hineingezogene Datei öffnen).
   Ein Modus greift nur über diese Schnittstelle und die gemeinsamen Funktionen auf das Programm zu.
6. **Handy und PC** werden bei jeder Änderung geprüft.
7. **Neue Einstellungen nur, wenn sie wirklich gebraucht werden.** Wer eine Option hinzufügt, prüft zuerst, ob sich eine bestehende entfernen lässt.
8. **Rechtliche und fachliche Grundlagen** (z. B. AVV Baulärm) stehen mit Fundstelle in der Oberfläche oder im README.

## Vorgehen

1. **Konzept festlegen.** Diese Datei abstimmen und ins Repo übernehmen.
2. **Gerüst bauen** (erledigt mit Version 2026-12-09 a: Aufteilung, `vendor/`, Modus-Schnittstelle; Reiter folgen mit dem zweiten Modus). Dazu gehören die Reiterleiste, die Modus-Schnittstelle, das Laden von `modi/*.js` und Leaflet unter `vendor/`.
   „Plan einpassen“ wird als Modus **Georeferenzierung** herausgelöst und behält seine nummerierten Schritte.
3. **Lärmmessung übernehmen** als `modi/laerm/` (erledigt mit Version 2026-12-09 c, mit Reitern; Grundkarte nur basemap.de farbig/grau). Projektdateien im Datenformat v2.
4. **Gemeinsame Projektdatei** für alle Modi, danach testen (Handy und PC). Begonnen mit Version 2026-12-09 ze: Projekte mit mehreren georeferenzierten Plänen im Browser (IndexedDB `ubue-projekte`) und als Datei (`app: "ubue-projekt"`, `lib/projekte.js`), im Modus Karten einzeln zuschaltbar. Standpunkte, Lärm-Messpunkte und Schutzgebietswahl folgen.
5. **Alte Tools abschalten.**
   - Das Lärm-Tool: GitHub Pages ausschalten, Repo archivieren (nicht löschen). Eine Weiterleitung ist nicht nötig, es wurde nie genutzt.
   - Das Repo wird in `ubue-maps` umbenannt. Dann ändert sich die Pages-Adresse, also Lesezeichen erneuern.
6. **Modus Karten** (erledigt mit Version 2026-12-09 d): alle Grundkarten und Ebenen; die anderen Modi zeigen nur, was sie brauchen.
7. **Schutzgebiete im Modus Karten:** zuerst bundesweit, danach die Länderdienste.
   - BfN (erledigt mit Version 2026-12-09 e): acht Kategorien, Start mit Natura 2000 und NSG.
   - Länder (begonnen mit Version 2026-12-09 g): Wasserschutzgebiete, festgesetzte Überschwemmungsgebiete, § 30-Biotope; Dienste in `dienste/schutz_laender.js`, Lücken füllt die Katalogsuche der Action. Wasserschutzzonen, Legende je Land und BfG-Ersatz für fehlende Länder mit Version 2026-12-09 i.
   - Wasser, Boden, Denkmal (erledigt mit Version 2026-12-09 f): aufklappbare Gruppen; Hochwasser-Gefahrenkarten der BfG, BÜK 200 der BGR, feste Hinweise zu Überschwemmungsgebieten, Gewässerrandstreifen, Altlasten, Kampfmitteln und Denkmalen.
8. **Feldwerkzeuge im Modus Karten** (erledigt mit Version 2026-12-09 zb): GPS-Standort, Messen von Strecke und Fläche (UTM), Standpunkte mit Export als GPX, KML und CSV (Rechenteil `lib/messen.js`).
9. **Wasserschutzzonen genauer** (erledigt mit Version 2026-12-09 zc): Klick mit Bedeutung der Zone, Stand, Verordnung mit Datum und Link und Behörde, auch beim BfG-Ersatz (`schutzWsg` in `lib/schutz.js`). Zonen einzeln schalten geht nicht, die Landesdienste liefern alle Zonen in einer Ebene (Idee „Wasserschutzzonen als eigene Ebenen“ in `IDEEN.md`). Die Action klickt je Land an einem selbst gefundenen Punkt in einem WSG (`scripts/gebiet_finden.py`) und zeigt die Felder im Bericht; seit 2026-12-11 bei allen Kategorien (auch Boden, Denkmale, Biotope, Hochwasser), nur an Punkten innerhalb des Landes. Seit Version 2026-12-11 f liest `schutzInfoLesen` auch ArcGIS-XML (Felder als Merkmale oder als FieldName/FieldValue-Paare), das bei BY, BB und dem BfG-Ersatz „kein Gebiet“ ergab.

Beschlossen am 2026-12-11: Die App soll auch nach langer Pause ohne Einarbeitung bedienbar sein. Das war der Grund gegen QGIS, dessen Lernkurve für die seltene Nutzung zu steil ist. Reihenfolge:

10. **Georeferenzierung geführt und Experte** (erledigt mit Version 2026-12-11 a).
    - **Geführt (Standard):** feste Reihenfolge, nur der aktuelle Schritt offen, „Weiter“ als Hauptaktion, Passpunkte mit Anleitung und Hinweis bei zu eng liegenden Punkten. Verfahren automatisch, Koordinatensystem aus dem Bundesland, „Weitere Werkzeuge“ ausgeblendet. Vor dem Speichern eine Ampel nach der mittleren Abweichung (Vorschlag: Gelb ab 1 m, Rot ab 3 m).
    - **Experte (Wahl im ⋯, wird gemerkt):** keine Reihenfolge, keine Nummern, keine Häkchen, kein „Weiter“. Gleichrangige Werkzeuggruppen (Ort, Plan, Lage und Form, Passpunkte, Export), am PC alle gleichzeitig aufklappbar. Alles sichtbar wie heute, Speichern jederzeit, die Ampel nur als Hinweis.
    - Für beide: verständliche Fehlermeldungen statt stillschweigend verschluckter Fehler, Tests für Export, Entzerrung und Projektdatei.
11. **Startseite „Was willst du tun?“:** drei große Karten (Plan einpassen, Lärm messen, Schutzgebiete prüfen) und „Weiterarbeiten“ mit dem zuletzt bearbeiteten Projekt. Mit dem Haken „Beim nächsten Öffnen nicht mehr zeigen“, der im Browser gemerkt wird; dann öffnet die App im zuletzt genutzten Modus. Über das ⋯ ist die Startseite jederzeit wieder erreichbar und der Haken dort abwählbar.
12. **Steckbrief „Schutzgebiete am Standort“** (erledigt mit Version 2026-12-11 c, nur Punkt; eine Fläche geben die Dienste nicht her): Ein Klick ergibt eine Liste aller betroffenen Kategorien mit Rechtsgrundlage, Quelle und Abfragedatum, als PDF oder zum Kopieren in den UBB-Bericht. Dazu, was nicht als Karte vorliegt (Altlasten, Kampfmittel) und bei welcher Behörde es anzufragen ist.
13. **Ablauftests** (erledigt mit Version 2026-12-11 a, `tests/ablauf/`) mit Playwright in der Action „Prüfen“, auch bei jedem Push nach `main`: Plan laden, einpassen, Passpunkte, GeoTIFF erzeugen und wieder einlesen, Lärmblatt erstellen.
14. **App-Installation und Dienst-Ampel** (erledigt mit Version 2026-12-11 d):
    - App auf dem Home-Bildschirm (PWA), startet ohne Netz. Projekte bleiben auch in Safari erhalten, nach einem Update erscheint der Hinweis „Neue Version, neu laden“.
    - Gestörte Dienste laut `dienste/status.json` meldet die App mit dem Ersatz, statt die Karte leer zu lassen.
15. **Bahn-km-Suche** (erledigt mit Version 2026-12-11 k): „6107 km 23,4“ in der Ortssuche springt an die Stelle, „km 23,4“ sucht im Kartenausschnitt; Fenster mit Koordinaten und „Angaben kopieren“. Streckenverzeichnis `bahngleise/strecken.json` von der Action „Bahnkilometer aktualisieren“, Rechnung in `lib/kmsuche.js`.
16. **GeoPDF-Export für Onsite** (geplant): Das Karten-Menü von Onsite nimmt GeoTIFF und GeoPDF; GeoPDF ist kleiner und druckbar.
17. **Bauzeiten-Check** (erledigt mit Version 2026-12-11 m, ⋯-Menü, `lib/bauzeiten.js`; Landesregeln BY, BB, MV, SH, weitere Länder nach Prüfung der Fundstellen): Datum und Maßnahme (Gehölzrodung, Baufeldfreimachung, Abriss, Gewässerarbeiten) → zulässig oder nicht, mit Paragraf (§ 39 Abs. 5, § 44 BNatSchG) und Abweichungen der Länder. Ohne externe Dienste, Fristen als Tabelle in `lib/` mit Tests.
18. **Eingriffs-Bilanz nach BKompV** (geplant): Flächen je Biotoptyp, Wertpunkte und Kompensationsbedarf; die Flächen kommen aus dem eingepassten Plan: Pläne kommen meist als Scan oder Bild, deshalb über dem Plan nachzeichnen (Flächenwerkzeug aus „Messen“), später optional „Farbe anklicken“ (gleichfarbige Fläche im Plan suchen). Landesverfahren optional.
19. **Betroffenheit einer Fläche** (erledigt mit Version 2026-12-11 o, Knopf in der Messleiste nach „Fertig“, `modi/karten/betroffen.js`, `lib/betroffen.js`): Baufeld zeichnen, Puffer wählen → je Kategorie im Baufeld, im Puffer mit Abstand, frei oder nicht geprüft, im Steckbrief-Fenster zum Kopieren. Ausgewertet wird das Kartenbild (WMS GetMap), weil die Dienste keine Umrisse liefern; Namen per Klick-Abfrage an den gefundenen Stellen.
20. **Wetter (DWD)** (erledigt mit Version 2026-12-11 q, `kern/wetter.js`): Unwetterwarnungen und Niederschlagsradar als Schalter unter „Über jeder Grundkarte einblenden“, laden alle 5 Minuten neu. Ebenennamen prüft die Action (`dienste/neu.js`).
21. **Topografische und historische Karten** (erledigt mit Version 2026-12-11 s, Grundkarten „Topografisch amtlich“ und „Historisch“, Dienste unter `dtk`, `hist`, `hist_alt` in `dienste/laender.js`): DTK25 der Länder (sonst TopPlus), historische Karte des Landes (sonst TopPlus grau) mit Umschalter „Stand um 1900 / vor 1850“. Bisher DTK: NRW, Berlin, MV, SH, dazu seit Version 2026-12-11 z Bayern, Brandenburg und Thüringen; Ebenen seit 2026-12-12 c fest eingetragen, weil die Suche nach „dtk25“ Übersichts-, Schwarz-Weiß- oder Farbauszugsebenen traf (Thüringen bietet nur Farbauszüge, die App legt sie übereinander); historisch: NRW (Neu- und Uraufnahme), Berlin und Brandenburg (Karte des Deutschen Reichs 1:25 000), Hamburg, Sachsen, Bayern (historische Luftbilder). Weitere Länder sucht die Action (`dienste/neu.js`). Seit 2026-12-12 h nach Prüfung dazu: DTK Hessen, Rheinland-Pfalz, Sachsen, Hamburg (Stadtkarte DK5); Brandenburg „vor 1850“ Schmettausche Karte 1767–1787 (Landesbetrieb Forst). Offen: DTK BW, NI, ST, HB (kein freier Dienst gefunden), Saarland (DTK und Ur-Messtischblätter ohne Web Mercator). Nutzen: Hinweise auf Altstandorte (§ 2 Abs. 5 BBodSchG), Gruben, alte Gewässer, Denkmalverdacht.
22. **Seitenfeld Karten und Handy** (erledigt mit Version 2026-12-11 t bis y): Abschnitt „Prüfen“ mit Baufeld, Stelle und Standort, Abschnitte am PC aufklappbar, Gebiete als Reiter, Handy-Leiste „Prüfen“ statt „Messen“; Fadenkreuz zum Zeichnen am Handy, Teilen des Steckbriefs, langes Drücken prüft die Stelle, Meldungen unten, ohne Zoomknöpfe am Handy, Blatt in drei Höhen, Feld „Karte“ als Blatt und gegliedert, Hinweis zur historischen Karte, Legende „Was sehe ich?“.
23. **Umgebungslärm** (geplant): Lärmkarten nach § 47c BImSchG (Straße der Länder, Schiene des Bundes vom EBA) als Gruppe „Lärm (Vorbelastung)“ mit Pegelklasse per Klick, auch im Modus Lärmmessung. Dienste sucht die Action.
24. **Artverbreitung FFH (BfN)** (geplant): Anhang-IV-Arten im 10-km-Raster für die saP-Vorprüfung (§ 44 Abs. 1 BNatSchG), per Klick und im Steckbrief; möglichst als Daten im Repo (wie die Bahnkilometer), Dienste und Downloads sucht die Action.

## Schutzgebiete im Modus Karten (Planung, nur Anzeige)

Alle Kategorien, die in der ökologischen Baubegleitung vorkommen. Bundesweite Daten über das BfN, sonst über Landesdienste.
Diese Landesdienste stehen wie die Luftbilder in `dienste/` und werden wöchentlich von der Action geprüft.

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
| Hochwasser-Gefahrenkarten (HQ häufig, 100, extrem; vorerst eine Ebene, getrennte Szenarien sucht die Action im nHWGK-Dienst) | §§ 73, 74, 78b WHG | BfG (bundesweit) |
| Bodenübersichtskarte BÜK 200 | § 2 Abs. 2 BBodSchG | BGR (bundesweit) |
| Bau- und Bodendenkmale | Denkmalschutzgesetze der Länder | Länder (Bodendenkmale oft nicht öffentlich) |
| Naturdenkmale, geschützte Landschaftsbestandteile | §§ 28, 29 BNatSchG i. V. m. Landesrecht | Länder (oft Landkreise; seit Version 2026-12-12 f angelegt) |
| Kompensationsflächen | § 17 Abs. 6 BNatSchG, Landesrecht | Länder (Kompensationsverzeichnis, z. B. Ökoflächenkataster BY; seit Version 2026-12-12 f angelegt) |

Stand 2026-12-12 h: Naturdenkmale BY, BE, HH, NI, SH; geschützte Landschaftsbestandteile BY, BE, NI, SH; Kompensationsflächen BE, BB, HB, HH. Weitere Kandidaten (z. B. Hessen nur mit Anmeldung, Sachsen-Anhalt nur Flächen der Straßenbauverwaltung) im Bericht der Action.

Hinweis: Altlasten-/Bodenschutzkataster (§ 11 BBodSchG i. V. m. Landesrecht) sind meist nicht öffentlich und deshalb nicht vorgesehen.
Die Gebiete werden nur angezeigt, jede Kategorie lässt sich ein- und ausschalten. Ein Klick zeigt Name, Kategorie und Quelle des Gebiets, aufklappbar alle Angaben des Dienstes (seit Version 2026-12-09 v).

Welcher Dienst in welchem Land geht, zeigt im Modus Karten die Übersicht „Was geht in welchem Bundesland“ (seit Version 2026-12-09 y, Rechenteil `lib/laenderstand.js`).

## Entwicklungsregeln

Beschlossen am 2026-12-08, nach Vorbild der Kochhelfer-App. Sie stehen in:
- `docs/entscheidungen/technik.md`: Dateigröße, Startgröße, Abhängigkeiten, Prüfung, Tests
- `docs/entscheidungen/gestaltung.md`: Oberfläche
- `docs/entscheidungen/design.md`: Aussehen (Farben, Schrift, Symbole, Texte), wird gemeinsam erarbeitet
- `CLAUDE.md`: Kurzfassung und Arbeitsweise

Ideen ohne Entscheidung stehen in `IDEEN.md`.

## Offene Punkte

- BfN-, BfG- und BGR-Dienst: Ebenennamen und ob sie die Klick-Abfrage an den Browser herausgeben (CORS), zeigt der erste Lauf von „Kartendienste prüfen“.
- Länderdienste: Für viele Länder fehlt noch die Adresse (`null` in `dienste/schutz_laender.js`). Die Kandidaten aus dem Katalog stehen im Bericht der Action. Bis dahin zeigt der BfG-Ersatz Wasserschutz- und Überschwemmungsgebiete; für § 30-Biotope gibt es keinen.
- Denkmale der Länder: Bau- und Bodendenkmale sind als Länderkategorien angelegt (seit Version 2026-12-09 za). Dienste eingetragen (Version 2026-12-09 zf, berichtigt zh): BE, HH und NI laufen; BB über EPSG:4326 (kein Web Mercator, Klick-Angaben ohne CORS-Freigabe), SL über den ArcGIS-Dienst direkt, SH über die INSPIRE-Ebenen Baudenkmal und archäologisches Kulturdenkmal. HB (Boden) nennt keine Ebenen, TH bietet nur eine Sammelebene „Schutzgebiete“ ohne Trennung, deshalb kein Eintrag. Für die übrigen sucht die Action im GDI-DE-Katalog. Die amtlichen Denkmallisten (PDF, ohne Flächen) kommen als Link je Land unter `denkmallisten`. Bodendenkmale halten manche Länder bewusst zurück, dort bleibt die Auskunft beim Landesamt.
