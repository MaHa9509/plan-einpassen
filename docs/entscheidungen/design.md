# Designregeln (Aussehen)

Ergänzt `gestaltung.md` (Aufbau der Bedienung) um das Aussehen. Wird gemeinsam Thema für Thema erarbeitet:
Ist-Stand mit Screenshot, Vorschlag mit Empfehlung, Entscheidung im Auswahlfenster. Danach wird die CSS angeglichen (eigener PR).

Stand: Farben beschlossen (2026-12-08); Schrift, Abstände, Symbole und Texte offen.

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

## 2. Schrift und Größen
Ist-Stand: Systemschrift (`system-ui`, Segoe UI, Arial). Zehn Schriftgrößen von 11 bis 26 px, darunter 12.5 px.

Offene Fragen: feste Stufen (z. B. klein, normal, Überschrift)? Mindestgröße für Hinweise?

## 3. Abstände und Ecken
Ist-Stand: Ecken 3, 6, 8, 9, 10, 12, 22 px gemischt.

Offene Fragen: zwei Eckenmaße (klein für Knöpfe, groß für Fenster)? Feste Abstandsstufen?

## 4. Symbole
Ist-Stand: Emoji in Reitern, Knöpfen und unterer Leiste (📐 🔊 🗺 🗂 💾 🌿 📄), Aussehen je Gerät verschieden.

Offene Fragen: bei Emoji bleiben oder eigene einfarbige Symbole (SVG)? Feste Zuordnung Symbol ↔ Bedeutung?

## 5. Sprache der Texte
Ist-Stand: Deutsch, kurze Knopfnamen, Hinweise in ganzen Sätzen, Rechtsgrundlagen mit Paragraf.

Offene Fragen: Verb oder Nomen auf Knöpfen („Speichern“ / „Bild speichern (PNG)“)? Du oder neutral in Hinweisen? Schreibweise von Abkürzungen (UBÜ, WSG, HQ100)?
