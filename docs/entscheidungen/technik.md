# Technik und Entwicklungsregeln

Beschlossen am 2026-12-08, nach Vorbild der Kochhelfer-App. Angepasst an UBÜ Maps: kein Build, reines JavaScript, GitHub Pages.
Was sich prüfen lässt, prüft die Action **„Prüfen“** bei jedem Pull Request (`.github/workflows/pruefen.yml`, Skript `scripts/pruefen.py`).
Der PR wird dann rot, statt nur eine Warnung zu zeigen.

Lokal prüfen: `python3 scripts/pruefen.py --basis origin/main`.

## Altlasten und Deckel

`scripts/pruefen_deckel.json` hält fest, was heute schon über den Regeln liegt:
- `zeilen`: Dateien über 300 Zeilen mit ihrer heutigen Länge
- `startgroesse_kb`: heutige Startgröße
- `ungenutzt`: bekannte ungenutzte Funktionen

Die Werte dürfen nur sinken. Ist ein Eintrag nicht mehr nötig, meldet die Prüfung das, und er wird ausgetragen.
Es gibt keine Aufräum-Runden. Eine Datei über dem Deckel wird aufgeteilt, wenn ohnehin an ihr gearbeitet wird.

## Größe und Aufbau
1. **Dateien höchstens 300 Zeilen** (`.js`, `.html`, `.css`, `.py`). Größere Teile kommen in eigene Dateien oder Unterordner.
   - Heutige Ausreißer stehen mit ihrer Länge als Deckel in einer Liste. Der Deckel darf nur sinken, nie steigen.
   - Wird eine Datei aufgeteilt, fliegt sie aus der Liste. Die Prüfung meldet veraltete Einträge.
   - Es gibt keine Aufräum-Runden. Neuer Code kommt in neue Dateien, und eine Datei über dem Deckel wird aufgeteilt, wenn ohnehin an ihr gearbeitet wird (z. B. `index.html` beim Bau des Gerüsts).
   - Seit Version 2026-12-09 a liegt keine Datei mehr darüber, der Deckel ist leer.
   - Ausgenommen sind reine Daten (`dienste/laender.js`, `bahnkm/`, `bahngleise/`, `grenzen/`) und `vendor/`.
2. **Startgröße höchstens 250 KB gepackt (gzip).** Gezählt wird alles, was beim Öffnen sofort geladen wird: HTML, eigene Skripte, Leaflet, proj4. Kartenkacheln und Daten zählen nicht.
   - Stand 2026-12-09 (Version a): 130 KB in 27 Dateien, davon Leaflet 41 KB und proj4 29 KB.
3. **Selten Gebrauchtes wird erst bei Bedarf geladen.** Dazu gehören pdf.js (erst beim Öffnen eines PDF) und jeder Modus (erst beim ersten Wechsel in den Modus).
4. **Aufbau der Dateien:**
   - `index.html`: nur das Gerüst. Es lädt die Skripte der Reihe nach als einfache Skripte (keine Module), die sich globale Namen teilen. Was beim Laden sofort läuft, darf nur Namen aus früher geladenen Dateien nutzen.
   - `kern/`: Karte, Karten je Modus (`kartenwahl.js`), Ebenen, Länderdienste, Ortssuche, Modus-Verwaltung (`modi.js`), Karte als Bild (`bild.js`, nur mit Lärmmessung und Karten geladen), Start (`start.js`, immer zuletzt)
   - Schutzgebiete und Restriktionen: Gruppen, Dienste (BfN, BfG, BGR) und Kategorien in `dienste/schutzgebiete.js` (gültiges JSON, von der Action geprüft; je Dienst eine WMS-Ebene), Klick-Abfrage und Auslesen in `lib/schutz.js`, Anzeige in `modi/karten/schutz.js`; Länderdienste in `dienste/schutz_laender.js` und `modi/karten/schutzlaender.js` (Prüfung: `scripts/schutz_pruefen.py`, Ersatzadressen gestörter Luftbild- und Flurstücksdienste: `scripts/ersatz_pruefen.py`, Ebenensuche in `scripts/ebenen_wahl.py`, Klick-Abfrage wie die App mit Rechnung aus `lib/schutz.js` über node in `scripts/klick_pruefen.py`, Bundes-Ersatz `bund` mit Prüfergebnis unter `schutz.laender._bund`); alles wird erst mit dem Modus Karten geladen.
   - `modi/<name>/`: ein Ordner je Modus, angemeldet mit `modusAnmelden()`. Weitere Modi werden erst beim ersten Öffnen geladen (`dateien`, auch Stildateien wie `css/laerm.css`); Lärmmessung und Karten melden sich dafür in `modi/<name>/modus.js` vorab an. Die Georeferenzierung wird vorerst immer geladen, weil der Kern noch an einigen Stellen auf sie zugreift.
   - `lib/`: Rechenlogik ohne Oberfläche, auch in Node ladbar (`module.exports`)
   - `css/`: `basis.css`, `handy.css` (Reihenfolge beibehalten), je Modus eine eigene Datei, die mit dem Modus geladen wird
   - `vendor/`: fremde Bibliotheken (Leaflet, proj4, pdf.js, Auszug der Lucide-Symbole)
   - **Version:** `?v=` an allen eigenen Adressen in `index.html` entspricht der Version im Kopf. So lädt der Browser nach einem Update keine veralteten Dateien aus dem Zwischenspeicher. Nachgeladene Dateien bekommen die Version über `VERSION` (`kern/grund.js`).
   - Wiederkehrende Oberflächenteile werden einmal als Baustein gebaut.
5. **Flüssiges Zoomen (seit Version 2026-12-09 z, `kern/karte.js`):**
   - Alle Kachel-Ebenen laden während eines Zooms keine Zwischenstufen. Die vorhandenen Kacheln werden vergrößert, nachgeladen wird am Ende (`updateWhenZooming:false`). Außerdem halten sie mehr Rand vor (`keepBuffer:4`).
   - WMS-Ebenen (Luftbild und Flurstücke der Länder, Schutzgebiete) nutzen 512-px-Kacheln, das ist ein Viertel der Anfragen an die Landesserver.
   - Der Ein-Finger-Zoom am Handy bewegt die Karte wie Leaflets Zwei-Finger-Zoom (`map._move` mit `pinch`). Ein `moveend` kommt erst beim Loslassen.
   - Gemessen bei 3 Stufen: Handy 1 statt 31 `moveend` und 14 statt 78 Kacheln, PC 27 statt 68 WMS-Anfragen.
   - Die Zoom-Animation bleibt aus, weil der Plan der Georeferenzierung ihr nicht folgt (möglicher späterer Schritt).
6. **Datendateien der Actions:** eine Kachel höchstens 1 MB (heute höchstens 0,55 MB). Ein Ordner wird größer als 100 MB → Rückfrage, z. B. stärker vereinfachen.

## Abhängigkeiten und Sicherheit
6. **Fremde Bibliotheken nur lokal unter `vendor/`.** Mit Versionsnummer im Ordnernamen und Lizenzdatei, ohne CDN. Neue Bibliotheken nur nach Rückfrage.
7. **Dependabot monatlich für die GitHub-Actions.** `vendor/` wird nur bei Bedarf aktualisiert, z. B. bei einer Sicherheitslücke oder einem Fehler.
8. **Keine Schlüssel oder Zugangsdaten im Repo.** Dienste, die eine Anmeldung brauchen, kommen nicht in `dienste/`.

## Qualität
9. **Automatische Prüfung bei jedem PR** (`.github/workflows/pruefen.yml`, nur Python- und Node-Bordmittel):
   - Syntax aller Skripte prüfen (`node --check`)
   - `dienste/*.js` muss gültiges JSON enthalten
   - Dateigröße und Startgröße einhalten
   - Tests laufen lassen
   - die Versionsangabe wurde hochgezählt, wenn sich ein Teil der App geändert hat, und alle `?v=` passen dazu
   - Schriftgrößen stehen nur in `css/schrift.css` (außer Druckblatt und Canvas)
   - Ecken nur über `css/masse.css`, Abstände auf dem 4-px-Raster, jede genutzte Variable ist definiert (Designprüfung in `scripts/pruefen_design.py`)
   - Farbwerte stehen nur in `css/farben.css` (sonst `var(--…)` bzw. `farbe("…")`, siehe `design.md`)
10. **Rechenlogik immer mit Tests**, z. B. Entfernungskorrektur, energetische Summe, Koordinatenumrechnung, Bahn-km.
    - Die Logik liegt in `lib/` als reine Funktionen.
    - Tests liegen in `tests/*.test.js` und laufen mit `node --test tests/*.test.js` ohne Pakete.
11. **Kein ungenutzter Code.** Die Prüfung meldet Funktionen, die nirgends aufgerufen werden. Bekannte Altlasten stehen unter `ungenutzt` in `scripts/pruefen_deckel.json`.
12. **Ablauftests im Browser** (seit Version 2026-12-11 a, `tests/ablauf/`): Die Action „Prüfen“ läuft bei jedem Pull Request und jedem Push nach `main`. Nach den Regeln spielt sie die Hauptabläufe mit Playwright in Chromium durch: Georeferenzierung geführt vom Plan bis GeoTIFF (Kopf und EPSG gelesen), KMZ und Projektdatei mit Wiederöffnen, die Rückfrage bei roter Ampel, den Expertenmodus, die Lärmmessung und die Karten am PC und am Handy. Fremde Dienste werden dabei abgewiesen, Skriptfehler lassen den Test scheitern. Playwright wird nur in der Action installiert, es ist keine Bibliothek der App.
13. **Fehler nicht verschlucken** (seit Version 2026-12-11 a, `kern/grund.js`): Unerwartete Fehler zeigt die Statuszeile (`fehlerMelden`, je Text einmal). Ergebnisse, die im Browser liegen (Lärmmessung, Standpunkte, Zwischenspeicher des Plans), werden über `merken()` gespeichert; geht das nicht (Speicher voll, privates Fenster), kommt einmal eine deutliche Meldung. Ein leeres `catch` bleibt nur für Einstellungen wie Grundkarte oder Ebenen.
14. **App und Start ohne Netz** (seit Version 2026-12-11 d): `manifest.webmanifest` mit Symbolen in `icons/` (Lucide „map“ auf Aktionsgrün; die Farbwerte im Manifest sind die einzige Ausnahme von `css/farben.css`, weil das Manifest kein CSS kennt). `sw.js` (angemeldet in `kern/app.js`) arbeitet „Netz zuerst“: Jede neue Version kommt sofort an, nur ohne Netz kommt die zuletzt geladene Fassung. Gespeichert wird je Datei ohne `?v=`, nur eigene Dateien, ohne `bahnkm/` und `bahngleise/`. Neue Version bei lange offener Seite: Vergleich der `?v=` aus `index.html` beim Zurückkehren, höchstens alle 30 Minuten. Die Ablauftests sperren den Service Worker, außer im App-Test (`tests/ablauf/app.test.js`).
15. **Dienst-Ampel** (seit Version 2026-12-11 d, `kern/dienstampel.js`): Gestörtes amtliches Luftbild oder gestörte Flurstücke des Landes in der Kartenmitte (laut `dienste/status.json`) meldet die Statuszeile einmal je Land und Dienst.
