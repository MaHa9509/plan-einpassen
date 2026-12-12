# UBÜ Maps

Ein einfaches Kartenprogramm im Browser für die Umweltfachliche Bauüberwachung, ohne QGIS-Kenntnisse. Oben wählt man die Aufgabe (Modus):

- **Georeferenzierung** (bisher „Plan einpassen“): Pläne, Kartenauszüge und Orthofotos einpassen. Ergebnis ist ein GeoTIFF, das man in QGIS einfach ins Kartenfenster zieht.
- **Lärmmessung:** Lageplan für das Baulärm-Protokoll als A4-Blatt mit Entfernungskorrektur nach AVV Baulärm.
- **Karten:** alle Grundkarten und Ebenen zum Anschauen (Luftbilder, topografische und historische Karten, basemap.de, OpenStreetMap, TopPlus, Straßen, Bahn, Flurstücke), dazu Schutzgebiete und Restriktionen (Natur, Wasser, Boden, Denkmal). Dazu GPS-Standort, Messen von Strecken und Flächen und Standpunkte mit Export. Der Ausschnitt lässt sich als Bild speichern oder drucken.

Am PC stehen die Modi als Reiter unter dem Titel, am Handy im Knopf oben in der Karte. Jeder Modus hat eine eigene Adresse (`#georef`, `#laerm`, `#karten`). Ohne Zusatz öffnet sich der zuletzt benutzte. Beim Wechsel bleiben Ort, Ausschnitt und die Daten aller Modi erhalten. Ein geladener Plan erscheint nur in der Georeferenzierung. Im Modus Karten lässt er sich im Feld „Karte“ mit „Plan in Bearbeitung“ zuschalten (entzerrt, sobald genug Passpunkte gesetzt sind, ohne Passpunkte und Griffe). Er liegt dann unter den Schutzgebieten, so sieht man, ob das Vorhaben sie berührt; der Klick zeigt weiter die Gebiete. Zu Beginn ist er aus, die Wahl bleibt gespeichert.

Alles läuft im Browser. Pläne und Messwerte werden nirgendwo hochgeladen.

**Als App:** UBÜ Maps lässt sich installieren (Menü ⋯ „Als App installieren“; auf dem iPhone in Safari „Teilen“ und „Zum Home-Bildschirm“). Als App startet es im eigenen Fenster, auch ohne Netz mit dem zuletzt geladenen Stand (Karten brauchen weiter Netz), und Safari löscht die Projekte nicht nach 7 Tagen. Ist die Seite lange offen und gibt es inzwischen eine neue Version, erscheint beim Zurückkehren „Neue Version von UBÜ Maps verfügbar“ mit „Jetzt neu laden“. Ist das amtliche Luftbild oder sind die Flurstücke des Landes laut der letzten Prüfung gestört, sagt die App das einmal je Land (beim Luftbild erscheint dann das Esri-Luftbild).

## Georeferenzierung

Über GitHub Pages aufrufen, oder das ganze Repo als ZIP herunterladen und `index.html` lokal im Browser öffnen (Chrome, Edge oder Firefox). `index.html` braucht die Ordner `css/`, `kern/`, `modi/`, `lib/`, `vendor/` und `dienste/` daneben. Alle Bibliotheken liegen im Repo, Internet braucht es nur für Karten und Ortssuche.

**Geführt oder als Experte.** Zu Beginn führt die App Schritt für Schritt: Ein Hinweis „Als Nächstes“ nennt den nächsten Schritt und hat genau einen Knopf (am PC unter der Werkzeugleiste, am Handy über der unteren Leiste). Das Verfahren ist automatisch, das Koordinatensystem folgt aus dem Bundesland, „Weitere Werkzeuge“ sind ausgeblendet. Beim Setzen der Passpunkte zählt die Statuszeile mit („Punkt 2 von mindestens 3 …“) und warnt, wenn ein Punkt zu nah an einem anderen liegt. Wer alles sehen will, schaltet im Menü ⋯ (am PC rechts neben dem Titel, am Handy in der Liste des Modus-Knopfs) den **Expertenmodus** ein: keine feste Reihenfolge und keine Nummern, die Gruppen „Ort finden“, „Plan laden“, „Lage und Form“, „Passpunkte“ und „Export“ lassen sich gleichzeitig aufklappen, alle Einstellungen (Verfahren, Maßstab, Koordinatensystem) sind sichtbar. Die Wahl bleibt gespeichert.

**Ampel vor dem Speichern:** Unter „Speichern“ zeigt eine Ampel die mittlere Abweichung der Passpunkte: grün unter 1 m, gelb bis 3 m, rot ab 3 m, dazu den Punkt mit der größten Abweichung. Unter 3 Passpunkten (und bei Thin-Plate-Spline und Dreiecksnetz) ist die Lage nicht prüfbar, die Ampel bleibt gelb. Im geführten Ablauf fragt die App bei Rot vor dem Speichern nach; im Expertenmodus ist die Ampel nur ein Hinweis.

1. **Ort finden:** Adresse suchen. Ort (für den Dateinamen), Bundesland und Koordinatensystem werden automatisch gesetzt.
2. **Plan laden:** JPG, PNG oder PDF auswählen oder ins Fenster ziehen. Optional einen Ausschnitt wählen.
3. **Grob einpassen:**
   - Plan anfassen und ziehen = verschieben
   - Ecke ziehen = größer/kleiner (mit `Alt`: Gegenecke bleibt fest)
   - Grüner Griff ↻ = drehen (mit `Umschalt` in 5°-Schritten)
   - Oder Maßstab und DPI eintragen und „Größe nach Maßstab setzen“
+ **Feinjustieren (optional, kann übersprungen werden):** Passpunkte setzen, erst im Plan, dann im Luftbild. Das Tool zeigt die Abweichung in Metern. Wurde der Plan danach von Hand verschoben oder gedreht, rechnet **An Passpunkte ausrichten** (ab 2 Punkten) ihn wieder genau auf die Punkte; „Zurück“ macht das rückgängig.
   Verfahren wählbar: Helmert, affin, projektiv sowie zum Entzerren Polynom 2. Ordnung (ab 6 Punkten), Thin-Plate-Spline und Gummituch/Dreiecksnetz (je ab 3 Punkten). Bei den Entzerrungsverfahren wird das Bild neu gerechnet; GeoTIFF und KMZ (nordausgerichtet, LatLonBox) enthalten das entzerrte Bild.
4. **Speichern:** Optional einen Bereich wählen, dann GeoTIFF, KMZ (Google Earth) oder Projektdatei speichern.

**Projekte (Pläne eines Bauvorhabens):** Unter „Plan laden“ (am Handy „Plan“, sobald es ein Projekt gibt) ein Projekt wählen oder mit „Neu“ anlegen. Ein eingepasster Plan kommt unter „Speichern“ mit **Im Projekt ablegen** hinein; ein aus der Liste geöffneter Plan wird dabei aktualisiert. Ein Tipp auf einen Plan in der Liste öffnet ihn wieder zum Bearbeiten, ✕ löscht ihn. Im Modus Karten zeigt das Feld „Karte“ unter „Eigene Pläne“ die Pläne des Projekts, jeden einzeln schaltbar (zu Beginn aus) und mit „zeigen“ zum Hinzoomen; sie liegen unter den Schutzgebieten. Projekte liegen nur in diesem Browser. **Projekt als Datei sichern** schreibt das ganze Projekt mit allen Plänen in eine Datei (`jjmmtt_projekt-name_projekt.json`); unter „Plan laden“ geöffnet, legt sie das Projekt wieder an, auch auf einem anderen Gerät. UBÜ Maps bittet den Browser beim ersten Ablegen, die Daten dauerhaft zu behalten. Safari auf dem iPhone löscht Browserdaten von Seiten, die 7 Tage nicht benutzt wurden (außer die Seite liegt auf dem Home-Bildschirm), deshalb wichtige Projekte als Datei sichern. Über „Projekt als Datei sichern“ steht, wann das Projekt zuletzt als Datei gesichert wurde; ist es noch nie oder seitdem geändert gesichert, ist der Hinweis farbig. Ältere Projektdateien mit einem Plan lassen sich weiter öffnen.

Am PC stehen Rückgängig, Plan ein/aus, Fixpunkt und Bahnstrecken immer oben in einer festen Leiste. Erledigte Schritte bekommen ein grünes ✓. Die Schritte sind klappbar: Ein Klick auf die Überschrift öffnet den Schritt, die anderen klappen zu und zeigen rechts eine Kurzinfo (Ort, Plan, Drehung, Passpunkte, Dateiname). Nach Suche, Laden und beim Setzen von Passpunkten öffnet sich der passende Schritt von selbst. Selten gebrauchte Einstellungen (Maßstab, Weiß ausblenden, Form) liegen unter „Weitere Werkzeuge“.

Dateiname: `jjmmtt_ort`, z. B. `261206_Ludwigsfelde.tif`

### Tastatur

| Taste | Wirkung |
|---|---|
| Pfeiltasten | Plan verschieben (mit `Umschalt` größere Schritte) |
| Leertaste | Plan ein-/ausblenden |
| `Strg` + `Z` | Rückgängig |
| `Esc` | Passpunkt abbrechen |

## Lärmmessung

1. **Kopf und Ort:** Titel für das Blatt eintragen, Adresse suchen, Kartengrundlage wählen (basemap.de farbig oder grau; andere Grundkarten und Ebenen gibt es in diesem Modus nicht).
2. **Punkte setzen:** Baumaschine (A), Immissionsort (I) oder Messort (M) wählen und in die Karte klicken. Punkte lassen sich verschieben und umbenennen.
3. **Maschinen und Messwerte:** je Maschine Messort und dort gemessenen Pegel L<sub>M</sub> eintragen.
4. **Entfernungskorrektur:** ΔL = k·lg(s<sub>I</sub>/s<sub>M</sub>) mit k = 20 (Punktquelle) oder 10 (Linienquelle), L<sub>I</sub> = L<sub>M</sub> − ΔL, mehrere Maschinen energetisch summiert. Je Immissionsort Gebiet und Tageszeit wählen: Vergleich mit den Immissionsrichtwerten nach AVV Baulärm Nr. 3.1.1, Hinweis auf Maßnahmen ab mehr als 5 dB Überschreitung (Nr. 4.1).
5. **Speichern:** Bild (PNG), Bild kopieren, Drucken/PDF (A4 quer), Tabelle kopieren (für Excel), Projekt speichern/laden (.json).

Am PC ist die Karte immer das A4-Blatt (quer) mit Legende, Nordpfeil und Maßstab: Was man sieht, kommt aufs Blatt. Am Handy arbeitet man in der ganzen Karte, „📄 Blatt“ zeigt den Ausschnitt auf dem Blatt.
Der Stand wird automatisch im Browser gespeichert. Eine Lärm-Projektdatei lässt sich auch in der Georeferenzierung öffnen oder ins Fenster ziehen, UBÜ Maps wechselt dann in die Lärmmessung.

## Standort, Messen und Standpunkte (Modus Karten)

Das Seitenfeld hat die Abschnitte **Prüfen**, **Schutzgebiete und Restriktionen**, **Messen und Standpunkte** und **Ausschnitt speichern**. Am PC klappt ein Klick auf die Überschrift einen Abschnitt auf, die anderen schließen sich; der zuletzt offene bleibt gespeichert. Am Handy zeigt „Prüfen“ in der unteren Leiste Prüfen und Messen zusammen; gezoomt wird mit zwei Fingern, der GPS-Knopf steht unten rechts. Die Version steht am Handy unten in der Liste des Modus-Knopfs. Blätter am Handy haben oben einen Griff: antippen oder ziehen wechselt zwischen klein, halb und ganz; das Feld „Karte“ öffnet sich als Blatt von unten, die Grundkarten seitlich wischen. Der Augen-Knopf **Was sehe ich?** in der Karte zeigt Grundkarte und eingeschaltete Schutzgebiete mit Rechtsgrundlage und Legende. Die Grundkarten stehen nach Häufigkeit: Luftbild amtlich, basemap.de, Topografisch amtlich, OpenStreetMap, Luftbild Esri, Historisch, dann die grauen und TopPlus. Topografische und historische Karte der Länder erscheinen ab Zoomstufe 12 (etwa ein Landkreis). Unter „Historisch“ steht, welches Kartenwerk das Land zeigt (z. B. NRW Preußische Neuaufnahme 1891–1912); wo es keins gibt, zeigt die Karte grau die heutige TopPlus. Beim Zeichnen am Handy zeigt ein Fadenkreuz die Kartenmitte: Karte verschieben und **Punkt setzen** tippen (Antippen geht auch). **Langes Drücken** auf die Karte (am PC rechte Maustaste) erstellt den Steckbrief für diese Stelle; im Steckbrief-Fenster gibt es am Handy **Teilen** (Mail, Messenger).

- **GPS-Standort:** Knopf mit dem Zielsymbol unter +/− in der Karte. Der erste Tipp zeigt den eigenen Standort als blauen Punkt mit Genauigkeitskreis, die Karte folgt. Verschiebt man die Karte, hört sie auf zu folgen; ein Tipp holt den Standort zurück, ein weiterer schaltet GPS aus. Der Browser fragt beim ersten Mal nach der Freigabe. Das geht nur über die Pages-Adresse (https), nicht beim lokal geöffneten `index.html`.
- **Messen:** im Seitenfeld unter „Messen und Standpunkte“ (am Handy unter „Prüfen“ in der unteren Leiste) **Strecke** oder **Fläche** wählen und Punkte in die Karte tippen. Die Leiste über der Karte zeigt Länge (mit letzter Teilstrecke) bzw. Fläche in m² und ha mit Umfang. Gerechnet wird in UTM (ETRS89, Zone nach Bundesland) wie im GIS. „Zurück“ nimmt den letzten Punkt weg, „Fertig“ lässt das Ergebnis stehen, „Schließen“ oder Esc räumt es weg.
- **Betroffenheit einer Fläche:** **Baufeld prüfen** (Abschnitt „Prüfen“), Eckpunkte setzen (z. B. über einem eingepassten Plan), Puffer wählen (0, 50, 100 oder 300 m) und **Prüfen** drücken. Eine gemessene Fläche lässt sich nach „Fertig“ ebenso mit **Betroffenheit** prüfen. UBÜ Maps lädt je Kategorie das Kartenbild über Fläche und Puffer, wertet es aus und listet im Steckbrief-Fenster: **im Baufeld** (mit Name, Zone, Kennung), **im Puffer** (mit Abstand, auf 5 m aufgerundet, unter 5 m „angrenzend“), kein Gebiet oder nicht geprüft (Dienst gestört, fehlt oder gibt sein Bild in diesem Browser nicht frei). Kopieren und Drucken wie beim Steckbrief. Das Raster der Prüfung (längere Seite des Rahmens ÷ 512) steht im Kopf; kleinere Flächen können fehlen. Länder-Kategorien prüft das Tool im Dienst des Landes in der Flächenmitte. Nur zur Orientierung.
- **Standpunkte:** „Punkte“ wählen und in die Karte tippen, oder **Standpunkt hier (GPS)** setzt einen Punkt an den aktuellen Standort (mit Genauigkeit). Jeder Punkt bekommt eine Nummer, Name, Notiz und **Blickrichtung** (Grad, 0 = Nord, z. B. für Fotostandpunkte) lassen sich in der Liste eintragen; am Handy misst der Kompass-Knopf die Richtung (Handy flach halten, Oberkante in Blickrichtung, magnetisch Nord). Die Karte zeigt die Richtung als Strich am Punkt, der Export nennt sie (CSV-Spalte „Blick (Grad)“, in GPX und KML in der Beschreibung); ein Tipp auf die Koordinaten zeigt den Punkt. Die Punkte bleiben im Browser gespeichert. Export als **GPX** (GPS-Geräte, Apps), **KML** (Google Earth) oder **CSV** (Excel, mit Breite/Länge und UTM-Koordinaten, Semikolon und Dezimalkomma).

Solange ein Mess-Werkzeug an ist, zeigt ein Klick in die Karte weder Gleis-Info noch Schutzgebiete.

## Ausschnitt speichern (Modus Karten)

Im Seitenfeld unter „Ausschnitt speichern“ (am Handy „Sichern“): Titel eintragen, dann **Bild speichern (PNG)** oder **Drucken / PDF**. Das Bild zeigt den Ausschnitt wie am Bildschirm mit Titel, Datum, Maßstab, Nordpfeil, der Legende der eingeschalteten Schutzgebiete mit Rechtsgrundlage und den Quellen. Ebenen von Diensten, die keine Kopie erlauben (CORS), fehlen im Bild; sie werden in der Quellenzeile genannt.

## Schutzgebiete und Restriktionen (Modus Karten)

Im Seitenfeld (am Handy „Gebiete“) stehen die Gruppen Natur, Wasser, Boden und Denkmal als Reiter. Jede Kategorie lässt sich mit Legende ein- und ausschalten, die Zahl am Reiter zeigt, wie viele an sind; Rechtsgrundlage und Abdeckung stehen bei eingeschalteten. „Alle ausschalten“ räumt die Karte. Beim ersten Öffnen sind FFH-, Vogelschutz- und Naturschutzgebiete an, die Wahl bleibt im Browser gespeichert. Ein Klick in eine Fläche zeigt Name, Kennung, Kategorie und Rechtsgrundlage der Gebiete an dieser Stelle; außerhalb der Flächen erscheint kein Fenster. Unter „Alle Angaben“ klappt je Gebiet eine Tabelle mit allen Feldern auf, die der Dienst liefert (z. B. Verordnungsdatum, Behörde, Fläche, Link zur Verordnung); technische Felder wie OBJECTID fehlen, Datum steht deutsch. Gibt ein Dienst die Angaben nicht an den Browser heraus, kommt einmal je Sitzung eine kurze Meldung; dann bleiben Farben und Legende. Lädt ein Dienst in diesem Browser keine einzige Kachel, erscheint eine Meldung statt einer leeren Karte.

**Steckbrief für eine Stelle (für den UBB-Bericht):** **Stelle prüfen** (Abschnitt „Prüfen“), dann die Stelle anklicken; **Hier prüfen** nimmt den eigenen Standort (GPS); oder „Steckbrief für diese Stelle“ im Fenster „Gebiete hier“. UBÜ Maps fragt alle Kategorien ab, auch ausgeschaltete, und listet je Kategorie: betroffen (mit Name, Zone und Kennung, oben und farbig), nicht geprüft (Dienst gestört, kein Dienst für das Land oder keine Antwort) oder „kein Gebiet an dieser Stelle“, jeweils mit Rechtsgrundlage und Quelle. Dazu Stelle in Grad und UTM, Bundesland, Abfragezeit, die **Bauzeiten (Sperrfristen)** nach Bundes- und Landesrecht (z. B. § 39 BNatSchG, § 17 BbgNatSchAG) und was es nicht als Karte gibt (Altlasten, Kampfmittel, Gewässerrandstreifen, Denkmale) mit der zuständigen Behörde. **Kopieren für den Bericht** legt eine Tabelle in die Zwischenablage, die sich in Word oder eine E-Mail einfügen lässt; **Drucken, PDF** druckt nur den Steckbrief. Abgefragt wird ein Punkt; für eine Fläche die Betroffenheit nutzen (unten). Nur zur Orientierung, maßgeblich sind Verordnungen und Behördenauskünfte.

Bei den Länderkategorien zeigt die Zeile die Legende des Landes in der Kartenmitte; ist die Kategorie an, steht darunter die ganze Legende (sie wechselt mit dem Land). Bei Wasserschutzgebieten nennt der Klick die Schutzzone mit Bedeutung (Zone I Fassungsbereich, II engere, III/IIIA/IIIB weitere Schutzzone), dazu, soweit der Dienst des Landes sie liefert, Stand (festgesetzt, geplant), Datum der Verordnung, einen Link zur Verordnung und die zuständige Behörde; sonst den Hinweis auf die untere Wasserbehörde (§ 52 WHG). Das gilt auch beim BfG-Ersatz. Bei der Bodenübersichtskarte BÜK 200 nennt der Klick die Leitböden der Legendeneinheit mit ihrem Kürzel, den Link zum Bodenprofil der BGR und den Hinweis auf den Maßstab 1:200 000 (nicht flurstücksgenau). Als eigene Ebenen schalten lassen sich die Zonen nicht: Die Dienste der Länder liefern alle Zonen in einer Ebene, in den Farben des Landes. Länder ohne eigenen oder mit gestörtem Dienst bekommen bei Wasserschutz- und Überschwemmungsgebieten den bundesweiten Dienst der BfG (Meldungen der Länder, Stand oft älter), an der Landesgrenze zugeschnitten; die Zeile zeigt, wie viele Länder das betrifft, Klick und Legende nennen dann die BfG als Quelle.

| Kategorie | Rechtsgrundlage |
|---|---|
| FFH-Gebiete (Natura 2000) | §§ 31–36 BNatSchG, FFH-RL 92/43/EWG |
| Vogelschutzgebiete (Natura 2000) | §§ 31–36 BNatSchG, Vogelschutz-RL 2009/147/EG |
| Naturschutzgebiete | § 23 BNatSchG |
| Nationale Naturmonumente | § 24 Abs. 4 BNatSchG |
| Nationalparke | § 24 Abs. 1 BNatSchG |
| Biosphärenreservate | § 25 BNatSchG |
| Landschaftsschutzgebiete | § 26 BNatSchG |
| Naturparke | § 27 BNatSchG |
| Hochwasser-Gefahrenflächen, alle Szenarien zusammen (HQ häufig, HQ100, HQ extrem; der BfG-Dienst trennt sie nicht) | § 74 Abs. 2 WHG |
| Bodenübersichtskarte BÜK 200 | Bodenfunktionen § 2 Abs. 2 BBodSchG |
| Wasserschutzgebiete (Länder) | §§ 51–53 WHG, Verordnungen der Länder |
| Überschwemmungsgebiete festgesetzt und vorläufig gesichert (Länder) | § 76 Abs. 2 und 3, § 78 WHG |
| Geschützte Biotope (Länder) | § 30 BNatSchG i. V. m. Landesrecht |
| Baudenkmale (Länder) | Denkmalschutzgesetze der Länder (z. B. Art. 1 Abs. 2 BayDSchG, § 2 DSchG BW) |
| Bodendenkmale (Länder) | Denkmalschutzgesetze der Länder (z. B. Art. 1 Abs. 4 BayDSchG, § 2 DSchG BW) |
| Naturdenkmale (Länder) | § 28 BNatSchG i. V. m. Landesrecht |
| Geschützte Landschaftsbestandteile (Länder) | § 29 BNatSchG i. V. m. Landesrecht |
| Kompensationsflächen (Länder) | § 17 Abs. 6 BNatSchG (Kompensationsverzeichnis), z. B. Art. 9 BayNatSchG Ökoflächenkataster |

Das Kästchen **Alle in …** oben im Reiter schaltet ein ganzes Schutzgut (Natur, Wasser, Boden, Denkmal) ein oder aus; halb gefüllt heißt: einige an.

Naturdenkmale, geschützte Landschaftsbestandteile und Kompensationsflächen erscheinen im Reiter „Natur“, sobald für ein Land ein Dienst gefunden ist (Suche über die Action „Kartendienste prüfen“). Stand: Naturdenkmale in Bayern, Berlin, Hamburg, Niedersachsen und Schleswig-Holstein, geschützte Landschaftsbestandteile in Bayern, Berlin, Niedersachsen und Schleswig-Holstein, Kompensationsflächen in Berlin, Brandenburg, Bremen und Hamburg.

Die Länder-Kategorien zeigen die Dienste der Länder im Kartenausschnitt ab Zoomstufe 8, an der Landesgrenze abgeschnitten. Unter dem Schalter steht, für wie viele Länder ein Dienst da ist. Klickt man in einem Land ohne Dienst, sagt das Tool das.

**Was geht in welchem Bundesland:** Der Link unter den Reitern (am Handy unter „Gebiete“) öffnet eine Übersicht. Oben stehen die bundesweiten Dienste (BfN, BfG-Hochwasser, BGR, Bahnkilometer und Gleise). Darunter folgt eine Tabelle mit einer Zeile je Land und den Spalten Luftbild, Flurstücke und je einer Spalte für jede Länderkategorie (WSG, ÜSG, Biotope, Bau- und Bodendenkmale). Die Zeichen bedeuten: ✓ Landesdienst geht, „Ersatz“ (Esri-Luftbild bzw. bundesweite Daten der BfG), ✗ gestört, – kein Dienst bekannt. Das Land in der Kartenmitte ist hervorgehoben. Ein Tipp auf eine Zelle zeigt Dienst, Quelle bzw. Rechtsgrundlage und die Meldung der Prüfung. Grundlage ist der letzte Lauf von „Kartendienste prüfen“ (Datum steht oben), die Übersicht fragt selbst keine Dienste ab. „Luftbild und Flurstücke live testen“ ruft je Land ein kleines Kartenbild an der Landeshauptstadt ab und trägt das Ergebnis ein. „Kopieren“ übernimmt die Übersicht als Text.

Feste Hinweise ohne Karte:
- **Wasser:** Die Gefahrenkarten sind keine festgesetzten Überschwemmungsgebiete (§ 76 WHG). Gewässerrandstreifen nach § 38 WHG, Breite nach Landesrecht.
- **Boden:** Altlasten (§ 11 BBodSchG) und Kampfmittel sind nicht öffentlich, Auskunft bei der Behörde.
- **Denkmal:** Bau- und Bodendenkmale führen die Länder; Fundmeldepflicht nach Landesrecht (z. B. Art. 8 BayDSchG, § 20 DSchG BW, § 14 NDSchG). Dienste sind für Berlin, Brandenburg, Bremen (Bodendenkmale), Hamburg, Niedersachsen, Saarland und Schleswig-Holstein eingetragen. Brandenburg bietet kein Web Mercator an, die Kacheln kommen dort in geografischen Koordinaten (EPSG:4326); Angaben per Klick gibt Brandenburg nicht an den Browser heraus. Für andere Länder sucht die Action im GDI-DE-Katalog. Ist unter `denkmallisten` in `dienste/schutz_laender.js` die amtliche Denkmalliste eines Landes eingetragen (meist PDF je Gemeinde, ohne Flächen), steht in der Gruppe ein Link für das Land in der Kartenmitte.

Quellen: Bundesamt für Naturschutz (BfN), WMS „Schutzgebiete in Deutschland“; Bundesanstalt für Gewässerkunde (BfG), Hochwassergefahrenkarten nach HWRM-RL (Daten der Länder); Bundesanstalt für Geowissenschaften und Rohstoffe (BGR), BÜK 200; Nutzung nach GeoNutzV. Die Dienste stehen in `dienste/schutzgebiete.js` und wird mit den Länderdiensten wöchentlich geprüft. Nur zur Orientierung: Maßgeblich sind die Schutzgebietsverordnungen und die Daten der Länder, deren Stand teils neuer ist als der des BfN. Die Länderdienste, auch die Denkmale, stehen in `dienste/schutz_laender.js`.

## Bauzeiten-Check (⋯-Menü, alle Modi)

Maßnahme (Gehölze fällen, Röhricht, Baufeldfreimachung, Abriss, Fledermaus-Winterquartiere, Grabenfräse), Zeitraum und Bundesland wählen. Das Fenster zeigt, welche Sperrfristen den Zeitraum treffen, mit den betroffenen Tagen, dem Paragrafen und den gesetzlichen Ausnahmen: rot Verbot (§ 39 Abs. 5 und 6 BNatSchG), gelb Hinweis (falls zutreffend, z. B. Allee oder Knick, oder übliche Bauzeitenregelung nach § 44 BNatSchG). Landesregeln sind für Bayern (Art. 16 BayNatSchG), Brandenburg (§ 17 BbgNatSchAG), Mecklenburg-Vorpommern (§ 19 NatSchAG M-V) und Schleswig-Holstein (Knickschutz, § 21 LNatSchG) hinterlegt. „Angaben kopieren“ ergibt eine Zeile für das Protokoll. Baumschutzsatzungen und die Bauzeitenregelung aus LBP, saP und Genehmigung gehen vor. Regeln in `lib/bauzeiten.js`.

## Kartendienste

**Karte und Ebenen:** Knopf „Karte“ (Ebenen-Symbol) oben rechts in der Karte (im Modus Karten am Handy in der unteren Leiste). Jeder Modus zeigt nur, was er braucht:

| Modus | Grundkarten | Ebenen |
|---|---|---|
| Georeferenzierung | amtliches Luftbild, Esri-Luftbild, basemap.de farbig und grau | Bahnstrecken, Bahnkilometer, Flurstücke |
| Lärmmessung | basemap.de farbig oder grau (Wahl im Seitenfeld, kein Knopf „Karte“) | keine |
| Karten | alle | alle |

Die eigene Wahl bleibt erhalten: Was ein Modus nicht anbietet, wird dort nur ausgeblendet und ist im Modus Karten wieder da.
- Grundkarte (eine aktiv, mit Vorschaubild): amtliches Luftbild der Länder, **Topografisch amtlich** (DTK25 der Länder, sonst TopPlus), **Historisch** (historische Karte des Landes, sonst TopPlus grau; darunter umschaltbar „Stand um 1900“ oder „Stand vor 1850“, den älteren Stand gibt es bisher nur für NRW), Esri-Luftbild, basemap.de farbig und grau, OpenStreetMap, TopPlus farbig und grau. Die Wahl bleibt im Browser gespeichert. Ohne eigene Wahl wird nach der Ortssuche automatisch das amtliche Luftbild gezeigt.
- **Luftbilder und Flurstücke aller Länder** automatisch, ohne Bundesland-Auswahl. Geladen werden nur die Landesdienste, deren Gebiet im Kartenausschnitt liegt (Luftbild ab Zoomstufe 10, Flurstücke ab 14), an der Landesgrenze zugeschnitten, darunter das Esri-Luftbild als Lückenfüller. Die Quellenangabe zeigt die Länder im Ausschnitt, sobald ihre Ebene sichtbar ist. Am Handy ist sie zu einem ©-Knopf unten rechts zugeklappt, ein Tipp öffnet sie. Das Bundesland bestimmt nur das Koordinatensystem.
- Über jeder Grundkarte einzeln schaltbar: Straßen und Ortsnamen (Esri), Bahnstrecken (OpenRailwayMap, Darstellung wählbar), Bahnkilometer, **Gewässer** (Flüsse, Bäche und Seen der BfG, bundesweit ohne kleine Gräben, mit den Namen der Bundeswasserstraßen) und getrennt davon die **Gewässerkilometer** (Kilometermarken der Bundeswasserstraßen der WSV, Hamburg in Flussmetern; weitere Länder, sobald die Action einen freien Dienst findet), Unwetterwarnungen und Niederschlagsradar des DWD (laden alle 5 Minuten neu; nicht in der Georeferenzierung), Flurstücke (ALKIS, wo verfügbar).

Für jedes Bundesland ist das amtliche Luftbild (DOP) hinterlegt, für einige Länder zusätzlich die Flurstücksgrenzen (ALKIS). Die Dienste stehen in `dienste/laender.js` und lassen sich dort anpassen. Welche Dienste in welchem Land gehen, zeigt im Modus Karten die Übersicht „Was geht in welchem Bundesland“ (siehe unten); dort lassen sich Luftbild und Flurstücke auch live testen.

Wenn ein amtliches Luftbild nicht lädt, schaltet das Tool automatisch auf das Esri-Luftbild um.

## Quellen

Luftbilder und Karten: Vermessungsverwaltungen der Länder, BKG (basemap.de, TopPlusOpen), Esri.
Bahnstrecken (optional): OpenRailwayMap, Daten © OpenStreetMap-Mitwirkende.
Bahnkilometer (optional): Kilometersteine (`railway=milestone`) aus OpenStreetMap, Daten © OpenStreetMap-Mitwirkende (ODbL). Sichtbar ab Zoomstufe 13, volle Kilometer gelb, ab Zoomstufe 16 auch Hektometer. Keine amtlichen DB-Angaben.

Gleis-Info (bei eingeschalteten Bahnstrecken oder Bahnkilometern): Klick auf ein Gleis öffnet ein Kästchen mit Strecke, Bahn-km (aus den nächsten Kilometersteinen interpoliert), Bahnseite in Kilometrierungsrichtung mit Abstand zur Gleisachse, Art und Nutzung, Gleisnummer, Elektrifizierung, Höchstgeschwindigkeit, Zugsicherung, Spurweite, Bauwerk, Betreiber und UTM-Koordinaten des Klickpunkts. „Angaben kopieren“ übernimmt die wichtigsten Werte in die Zwischenablage. Für die Bahnseite neben das Gleis auf die gewünschte Seite klicken.

Bahn-km-Suche: In der Ortssuche „6107 km 23,4“ (auch „Strecke 6107 km 23.4“ oder „6107/23,4“) eingeben, die Karte springt an die Stelle der Strecke. „km 23,4“ ohne Streckennummer sucht im aktuellen Kartenausschnitt. Die Stelle wird zwischen den beiden nächsten Kilometersteinen aus OpenStreetMap interpoliert; das Fenster nennt die Steine, die UTM-Koordinaten des Landes und hat „Angaben kopieren“ zum Übernehmen ins Protokoll. Gibt es mehrere Stellen (Kilometersprung, mehrere Strecken), sind alle markiert. Ein Klick weit weg von jedem Gleis bleibt ohne Meldung, knapp daneben kommt der Hinweis „Gleis knapp verfehlt“. Daten aus OpenStreetMap, keine amtlichen DB-Angaben.

## Kartendienste der Länder

Die Luftbild- und Flurstücksdienste stehen in `dienste/laender.js` und lassen sich dort anpassen. Der Inhalt muss gültiges JSON bleiben.

Die GitHub Action **„Kartendienste prüfen“** (`.github/workflows/kartendienste.yml`, Skript `scripts/dienste_pruefen.py`) ruft jeden Montag alle Dienste ab:
- Sind die eingetragenen Ebenen noch vorhanden? Ebenen mit Jahreszahl im Namen (z. B. Bremen `dop10_2025_HB`) werden automatisch durch die neueste gleich aufgebaute Ebene ersetzt.
- Wurde eine Ebene ohne Jahreszahl umbenannt (z. B. `sn_dop_020` → `sn_dop_020_rgb`), wird die neue Ebene genommen.
- Liefert der Dienst an der Landeshauptstadt ein Bild? Wenn nicht, probiert die Action ohne Stil, als JPEG und mit der anderen WMS-Version. Die Variante, die funktioniert, übernimmt das Tool automatisch.

- Schutzgebiete und Restriktionen (`dienste/schutzgebiete.js`, BfN, BfG, BGR): jede Kategorie am Testpunkt ihres Dienstes. Fehlt eine Ebene, sucht die Action sie über die Suchwörter in Name oder Titel. Dazu wählt sie je Dienst das Format für die Klick-Abfrage.

- Schutzgebiete der Länder (`dienste/schutz_laender.js`): je Land und Art den Dienst an der Landeshauptstadt. Die Ebene findet die Action über Suchwörter (die Datei braucht nur die Adresse). Für Länder ohne Dienst sucht sie im GDI-DE-Geodatenkatalog nach passenden WMS und listet die Kandidaten im Bericht (bei Sachsen ohne Treffer aus Sachsen-Anhalt und Niedersachsen); eingetragen wird von Hand. Bei Wasserschutzgebieten wählt sie die Ebenen der Schutzzonen. Zusätzlich fragt sie je Dienst eine Kachel so an wie die App (alle Kategorien zusammen, auch mit Herkunft GitHub Pages) und nennt Format und Größe der Antwort; leere Kacheln sind nur wenige hundert Byte groß. Außerdem stellt sie für jeden funktionierenden Dienst die Klick-Abfrage so wie die App (Herkunft GitHub Pages) und nennt, ob der Dienst die Angaben an den Browser freigibt und welche Felder „Alle Angaben“ am Prüfpunkt zeigen würde ; zusätzlich klickt sie je Kategorie und Land an einem selbst gefundenen Punkt mitten in einem Gebiet innerhalb des Landes (`scripts/gebiet_finden.py`) und zeigt dort Felder und Werte, bei „kein Gebiet“ den Anfang der Antwort; Adresse und Aufbereitung kommen dafür aus `lib/schutz.js` (`scripts/klick_pruefen.py`). Den bundesweiten Ersatz der BfG (`bund`) prüft sie mit; der Bericht listet die angebotenen Ebenen, passende zuerst. Ebenen, die ein anderes Land nennen (z. B. „Bremen“ im Dienst von Niedersachsen), wählt die Suche nicht. Einträge mit `nur_bericht` prüft die Action, das Tool zeigt sie aber erst, wenn die Ebene fest eingetragen ist. Mit `titel` sucht die Action die Ebenen über ihren Titel, falls der Anbieter die Namen ändert (Niedersachsen hängt Zahlen an); findet sie einen Titel nicht, nimmt sie die eingetragenen Namen und meldet das. Bei gestörten Diensten und bei `nur_bericht` listet der Bericht alle angebotenen Ebenen, sonst die ersten 40.

- Neue Daten in Prüfung (`dienste/neu.js`): Für die Dienste dort listet die Action die Ebenen (mit `suche` passende zuerst), zu den Themen sucht sie im GDI-DE-Katalog Dienste und Downloads, bei `laender` je Bundesland. Das steht nur im Bericht unter „Neue Daten“; eingetragen wird von Hand.

Das Ergebnis steht in `dienste/status.json`. Liefert ein Luftbild- oder Flurstücksdienst kein Bild, probiert die Action die Ersatzadressen unter `alternativen` in `dienste/laender.js`; eine funktionierende übernimmt das Tool automatisch. Sonst nennt der Bericht die angebotenen Ebenen und passende Dienste aus dem GDI-DE-Geodatenkatalog. Das Tool verwendet ersetzte Ebenen automatisch und überspringt gestörte Dienste (dort erscheint das Esri-Luftbild; gestörte Schutzgebiets-Kategorien lassen sich nicht einschalten). Bei Auffälligkeiten legt die Action ein GitHub-Issue mit dem Label `kartendienste` an. Sind alle Dienste wieder in Ordnung, schließt sie es. Von Hand: **Actions** → **Kartendienste prüfen** → **Run workflow**.

## Landesgrenzen

Die Action „Bahnkilometer aktualisieren“ schreibt zusätzlich die Grenzen der Bundesländer aus OSM nach `grenzen/laender.json` (auf 15 m vereinfacht). Damit:
- setzt das Tool das Bundesland und damit das Koordinatensystem automatisch nach Plan- bzw. Kartenmitte, solange unter „Ort finden“ „automatisch“ eingestellt ist,
- schneidet es die Luftbilder und Flurstücke genau an der Landesgrenze ab.

Ohne diese Datei (vor dem ersten Lauf oder bei lokal geöffneter Datei) nimmt das Tool rechteckige Rahmen.

## Bahnkilometer aktualisieren (GitHub Action)

Kilometersteine (`bahnkm/`) und Gleise mit ihren Merkmalen (`bahngleise/`) liegen als kleine Kacheldateien im Repo und werden mit der Seite ausgeliefert. Erzeugt werden sie von der GitHub Action **„Bahnkilometer aktualisieren“** (`.github/workflows/bahnkm.yml`): Sie lädt den Deutschland-Auszug von Geofabrik, filtert Kilometersteine und Gleise mit `osmium` und schreibt die Kacheln mit `scripts/bahnkm_kacheln.py` und `scripts/bahngleise_kacheln.py`. Dazu kommt `bahngleise/strecken.json` (Streckennummer → Kacheln) für die Bahn-km-Suche.

- Läuft automatisch am 3. jedes Monats.
- Von Hand: auf GitHub **Actions** → **Bahnkilometer aktualisieren** → **Run workflow**.
- Sind die Ordner noch leer (oder wird `index.html` lokal als Datei geöffnet), fragt das Tool ersatzweise die Overpass-API ab und versucht es bei Überlastung automatisch erneut.

## Entwicklung

Regeln für die Weiterentwicklung stehen in `docs/entscheidungen/` (`technik.md`, `gestaltung.md`), das Konzept für UBÜ Maps in `KONZEPT.md`.
Jeder Pull Request und jeder Push nach `main` wird von der Action **„Prüfen“** geprüft: Dateigröße, Startgröße, Syntax, Dienste-JSON, ungenutzter Code, Versionsangabe und Tests.
Lokal geht das mit `python3 scripts/pruefen.py --basis origin/main`. Danach laufen die **Ablauftests** im Browser (`tests/ablauf/`, mit Playwright): Plan einpassen bis GeoTIFF, KMZ und Projektdatei, Expertenmodus, Lärmmessung und Karten, ohne fremde Dienste. Lokal mit `node --test tests/ablauf/*.test.js`.

Aufbau: `index.html` ist nur das Gerüst. Gemeinsame Teile stehen in `kern/`, jeder Modus in `modi/<name>/` (`modi/georef/`, `modi/laerm/`), Rechenlogik mit Tests in `lib/` und `tests/`, fremde Bibliotheken in `vendor/`.
