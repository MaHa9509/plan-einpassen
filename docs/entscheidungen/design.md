# Designregeln (Aussehen)

Ergänzt `gestaltung.md` (Aufbau der Bedienung) um das Aussehen. Wird gemeinsam Thema für Thema erarbeitet:
Ist-Stand mit Screenshot, Vorschlag mit Empfehlung, Entscheidung im Auswahlfenster. Danach wird die CSS angeglichen (eigener PR).

Stand: alle fünf Themen beschlossen (2026-12-08): Farben, Schrift, Abstände und Ecken, Symbole, Texte. Neue Themen kommen auf dieselbe Weise dazu.

## 1. Farben (beschlossen 2026-12-08, Version 2026-12-09 k)
Jede Farbe hat genau eine Bedeutung. Alle Werte stehen nur in `css/farben.css` als CSS-Variablen; CSS nutzt `var(--…)`,
JS für Leaflet-Linien und Bilder `farbe("…")` (`kern/karte.js`). `scripts/pruefen.py` meldet Farbwerte an anderer Stelle.
Vorher waren es 39 verschiedene Werte, jetzt 22 (mit GPS-Standort und Messen seit Version 2026-12-09 zb).

| Variable | Wert | Bedeutung |
|---|---|---|
| `--aktion` | `#1f7a4d` | Hauptaktion, Knöpfe, gewählter Modus, Schrittnummer |
| `--aktion-dunkel` | `#155c38` | **aktives Werkzeug** (z. B. „Passpunkte setzen“ läuft, Knopf der Handy-Leiste an), Text auf hellem Grün |
| `--aktion-hell` | `#e3f3ea` | gewählt, Meldung ok, Ring um das aktive Werkzeug |
| `--fehler` | `#c0392b` | nur Fehler, Löschen, Überschreitung eines Richtwerts |
| `--achtung-hell` / `--achtung` | `#fff3cd` / `#7a5a00` | Meldung Achtung: etwas fehlt oder geht nur eingeschränkt („Bitte zuerst einen Plan laden“, Luftbild umgeschaltet) |
| `--fehler-hell` / `--fehler-dunkel` | `#fbe6e3` / `#8a2316` | Meldung Fehler: etwas ist schiefgegangen |
| `--info-hell` / `--info` | `#e8eef8` / `#23406e` | Meldung Info: Anleitung, Fortschritt |
| `--marke-plan` | `#e0322b` | Passpunkt und Rahmen im Plan |
| `--marke-karte` | `#1a5fb4` | Passpunkt in der Karte, Speicherbereich |
| `--marke-km` | `#ffd400` | volle Bahnkilometer |
| `--marke-gleis` | `#ff7a00` | gewähltes Gleis, Punkt der Bahn-km |
| `--marke-gps` | `#1a73e8` | eigener Standort (GPS) mit Genauigkeitskreis |
| `--marke-mess` | `#d81b60` | Messlinie, Messfläche, Standpunkte (Modus Karten) |
| `--text` | `#222` | Text, auch auf Blatt und Bild |
| `--text-hinweis` | `#5b6670` | Hinweise, Lärm-Entfernungslinien, Kartenrahmen im Bild |
| `--rand-feld` | `#bbb` | Rand von Eingabefeldern |
| `--linie` | `#ddd` | Trennlinien, Kartenhintergrund im Bild |
| `--flaeche` / `--weiss` | `#f6f6f3` / `#fff` | Seitenfeld / Fenster, Knöpfe |

Regeln:
- **Rot heißt Fehler.** Aktive Werkzeuge sind dunkelgrün, nie rot.
- **Meldungen in vier Stufen:** ok, Info, Achtung, Fehler (`status(text,"ok"|"info"|"warn"|"err")`). Achtung, wenn der Nutzer etwas tun muss oder etwas nur eingeschränkt geht; Fehler, wenn etwas schiefgegangen ist.
- **Marken auf der Karte** haben eigene kräftige Signalfarben, damit sie auf Luftbildern auffallen. Sie gehören nicht zur Oberfläche, das Rot der Plan-Passpunkte ist kein Fehler.
- **Kontrast:** Schrift erreicht auf ihrem Hintergrund mindestens 4,5:1 (WCAG AA).
- Neue Farbe nur, wenn keine vorhandene Bedeutung passt; dann erst hier eintragen, dann in `css/farben.css`.
- Halbdurchsichtiges Weiß (`rgba(255,255,255,…)`) für Beschriftungen auf der Karte ist erlaubt.

## 2. Schrift und Größen (beschlossen 2026-12-08, Version 2026-12-09 m)
Fünf Stufen in `rem` in `css/schrift.css`, damit die Schrift mit der im Browser eingestellten Größe mitwächst.
Vorher gab es 19 Größen von 10 bis 26 px. CSS nutzt `var(--schrift…)`; `scripts/pruefen.py` meldet Schriftgrößen an anderer Stelle.

| Variable | Größe | Wofür |
|---|---|---|
| `--schrift-klein` | 12 px (.75rem) | Quellen, Reiter, Handy-Leiste, Zahl an der Gruppe, Tabellen |
| `--schrift-hinweis` | 13 px (.8125rem) | Hinweise, Feldbeschriftungen, Popup, Listen |
| `--schrift` | 14 px (.875rem) | Grundschrift: Knöpfe, Eingaben, Schalter, Meldungen, Überschriften im Seitenfeld |
| `--schrift-titel` | 16 px (1rem), halbfett | Fensterköpfe; Eingaben am Handy (unter 16 px zoomt iOS beim Antippen) |
| `--schrift-gross` | 20 px (1.25rem) | App-Titel, Symbole |
| `--schrift-karte` | 11 px (.6875rem), halbfett | nur Beschriftungen auf der Karte (Bahn-km, Quellenzeile) |

Regeln:
- **Nur zwei Gewichte:** normal (400) und halbfett (600).
- **Schriftart:** Systemschrift am Bildschirm, Arial im Druck.
- **Druck mit fester Größe:** A4-Blatt der Lärmmessung und gespeicherte Bilder (Canvas) in Arial 11/12/13/15/16 px. Das Blatt hat eine feste Größe und wird als Ganzes verkleinert.
- **Große Schrift darf nichts zerschießen:** Getestet wird mit 150 % Browserschrift.
  - Leisten mit fester Breite (Handy-Leiste) wachsen nur bis zur Bildschirmbreite (`min(…, vw)`).
  - Lange Namen kürzen mit „…“ (Modus-Reiter, Modus-Knopf).
  - Die Werkzeugleiste am PC bricht um.

## 3. Abstände und Ecken (beschlossen 2026-12-08, Version 2026-12-09 n)
Vorher gab es 8 Eckenmaße und 16 Abstandswerte (1–20 px).

| Variable (`css/masse.css`) | Maß | Wofür |
|---|---|---|
| `--ecke-klein` | 3 px | Kartenbeschriftung (Bahn-km), Tasten |
| `--ecke` | 6 px | Knöpfe, Eingaben, Kacheln, Schritte |
| `--ecke-gross` | 12 px | Fenster, Meldungen, Handy-Blatt |
| `--ecke-rund` | 999 px | Pillen (Modus-Knopf, Zahl an der Gruppe); Punkte und Kreise mit `50%` |

**Abstände auf dem 4-px-Raster:**

| Abstand | Wofür |
|---|---|
| 4 px | eng, z. B. zwischen Symbol und Text |
| 8 px | zwischen Knöpfen und Feldern |
| 12 px | Innenabstand von Knöpfen und Fenstern |
| 16 px | Rand des Seitenfelds, zwischen Abschnitten |
| 24 px | große Trennung |

Ausnahmen:
- Bis 3 px für Feinarbeit an Kartenbeschriftungen und Linien.
- Größere Vielfache von 4 nur für Platzhalter, z. B. den Platz für die Handy-Leiste.
- Abstände stehen als Zahl in px (keine Variablen), Ecken nur als Variable.

`scripts/pruefen.py` (Teil `scripts/pruefen_design.py`) prüft beides und meldet außerdem jede Variable `var(--…)` oder `farbe("…")`, die nirgends definiert ist.

## 4. Symbole (beschlossen 2026-12-08, Version 2026-12-09 p)
Einfarbige Linien-Symbole aus **Lucide** (Lizenz ISC) statt Emoji. Emoji sehen auf jedem Gerät anders aus und passen nicht zu den Farben; die Symbole nehmen die Textfarbe an (grün, weiß auf dunkelgrün, grau).

- Der Auszug liegt in `vendor/lucide-1.89.0/symbole.js`, nur die Symbole, die die App nutzt. Ein weiteres Symbol: Datei `icons/<name>.svg` aus dem npm-Paket `lucide-static` dort eintragen.
- Einbinden: in JS `sym("search")`, im festen HTML `<i data-sym="search"></i>` (`kern/symbole.js`). Größe 1,25 × Schrift, Linienstärke 2.
- Gilt überall in der Oberfläche: Modus-Wahl, Handy-Leisten, PC-Werkzeugleiste, Knopf „Karte“, Hinweise. Kartenmarken (Passpunkte, Lärmpunkte, Drehgriff ↻) bleiben eigene Zeichen.
- Textzeichen wie ✓ ✕ ▸ ▾ ↻ bleiben, sie sehen überall gleich aus.
- **Ein Symbol je Bedeutung**, auch über die Modi hinweg:

| Bedeutung | Symbol (Lucide) |
|---|---|
| Georeferenzierung / Lärmmessung / Karten | `triangle-right` / `volume-2` / `map` |
| Ort suchen | `search` |
| Plan laden | `image` |
| Passpunkte setzen | `crosshair` |
| Messpunkte (Lärm) | `mic` |
| Plan aus / Plan an | `eye-off` / `eye` |
| Fixpunkt setzen / lösen | `pin` / `pin-off` |
| Zurück | `undo-2` |
| Mehr | `ellipsis` (⋯) |
| Sichern, Speichern | `download` |
| Messwerte | `table` |
| A4-Blatt, Drucken | `printer` |
| Schutzgebiete | `leaf` |
| Karte und Ebenen | `layers` |
| Bahnstrecken | `train-front` |
| GPS-Standort aus / an, Karte folgt | `locate` / `locate-fixed` |
| Messen | `ruler` |
| Strecke messen / Fläche messen | `spline` / `pentagon` |
| Standpunkt | `map-pin` |

`scripts/pruefen.py` meldet Emoji in der Oberfläche und Symbolnamen, die im Auszug fehlen.

## 5. Sprache der Texte (beschlossen 2026-12-08, Version 2026-12-09 q)
- **Neutral im Infinitiv**, ohne Anrede und ohne „Bitte“: „Zuerst einen Plan laden.“, „Weiter hineinzoomen.“ Kurz und sachlich, passt auch auf Ausdrucke.
- **Knöpfe:**
  - Handy-Leiste: ein kurzes Wort („Ort“, „Punkte“, „Sichern“). „Sichern“ ist dort die Kurzform von „Speichern“, weil „Speichern“ in der Leiste mit 8 Knöpfen abgeschnitten würde.
  - Seitenfeld und Werkzeugleiste: Objekt + Verb, beim Speichern mit Format („Bild speichern (PNG)“, „GeoTIFF für QGIS speichern“).
  - Auswahlknöpfe nennen, was gewählt wird („Baumaschine (A)“, „Ganzer Plan“).
- **Meldungen:** zuerst, was ist, dann, was zu tun ist.
  - Fehler: „… nicht möglich.“ plus Ausweg, z. B. „Kopieren nicht möglich. Text markieren und mit Strg+C kopieren.“
  - Erfolg kurz im Perfekt-Partizip: „Bild kopiert.“
- **Abkürzungen:** Fachkürzel (WSG, ÜSG, HQ100, FFH, Bahn-km) ohne Erklärung; Kategorienamen ausgeschrieben, Rechtsgrundlagen mit Paragraf. „z. B.“, „d. h.“, „u. a.“ mit Leerzeichen.

`scripts/pruefen.py` meldet in der Oberfläche (index.html und Zeichenketten in JS) „z.B.“ ohne Leerzeichen, Anrede (du, Sie, Ihr) und „Bitte“.
