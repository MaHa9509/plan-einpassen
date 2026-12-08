# Designregeln (Aussehen)

Ergänzt `gestaltung.md` (Aufbau der Bedienung) um das Aussehen. Wird gemeinsam Thema für Thema erarbeitet:
Ist-Stand mit Screenshot, Vorschlag mit Empfehlung, Entscheidung im Auswahlfenster. Danach wird die CSS angeglichen (eigener PR).

Stand: Farben und Schrift beschlossen (2026-12-08); Abstände, Symbole und Texte offen.

## 1. Farben (beschlossen 2026-12-08, Version 2026-12-09 k)
Jede Farbe hat genau eine Bedeutung. Alle Werte stehen nur in `css/farben.css` als CSS-Variablen; CSS nutzt `var(--…)`,
JS für Leaflet-Linien und Bilder `farbe("…")` (`kern/karte.js`). `scripts/pruefen.py` meldet Farbwerte an anderer Stelle.
Vorher waren es 39 verschiedene Werte, jetzt 20.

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

## 3. Abstände und Ecken
Ist-Stand: Ecken 3, 6, 8, 9, 10, 12, 22 px gemischt.

Offene Fragen: zwei Eckenmaße (klein für Knöpfe, groß für Fenster)? Feste Abstandsstufen?

## 4. Symbole
Ist-Stand: Emoji in Reitern, Knöpfen und unterer Leiste (📐 🔊 🗺 🗂 💾 🌿 📄), Aussehen je Gerät verschieden.

Offene Fragen: bei Emoji bleiben oder eigene einfarbige Symbole (SVG)? Feste Zuordnung Symbol ↔ Bedeutung?

## 5. Sprache der Texte
Ist-Stand: Deutsch, kurze Knopfnamen, Hinweise in ganzen Sätzen, Rechtsgrundlagen mit Paragraf.

Offene Fragen: Verb oder Nomen auf Knöpfen („Speichern“ / „Bild speichern (PNG)“)? Du oder neutral in Hinweisen? Schreibweise von Abkürzungen (UBÜ, WSG, HQ100)?
