# Designregeln (Aussehen)

Ergänzt `gestaltung.md` (Aufbau der Bedienung) um das Aussehen. Wird gemeinsam Thema für Thema erarbeitet:
Ist-Stand mit Screenshot, Vorschlag mit Empfehlung, Entscheidung im Auswahlfenster. Danach wird die CSS angeglichen (eigener PR).

Stand: **Grundgerüst** (2026-12-08). Noch keine Regel beschlossen.

## 1. Farben
Ist-Stand: feste Farbwerte in `css/*.css`, ohne Variablen, 39 verschiedene Werte (mit Kurzformen wie `#fff`).
- Aktion (Knöpfe, gewählter Modus): `#1f7a4d`, daneben fast gleich `#1f6f43`
- Achtung/Fehler: `#c0392b`, daneben `#e0322b` (Passpunkte, Eckgriffe)
- Meldungen: ok `#e3f3ea`/`#155c38`, Fehler `#fbe6e3`/`#8a2316`
- Flächen: Seitenfeld `#f6f6f3`, Linien `#e2e2dc`, `#ddd`
- Schrift: `#222`, Hinweise `#5b6670`, `#555`, `#666`

Offene Fragen: eine Farbe je Bedeutung als CSS-Variable? Achtung (gelb) getrennt von Fehler (rot)? Farben der Kartenmarken (Passpunkte, Messpunkte) festlegen?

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
