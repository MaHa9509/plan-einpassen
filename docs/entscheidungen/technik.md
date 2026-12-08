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
   - Heute über der Grenze: `index.html` mit 1840 Zeilen.
   - Ausgenommen sind reine Daten (`dienste/laender.js`, `bahnkm/`, `bahngleise/`, `grenzen/`) und `vendor/`.
2. **Startgröße höchstens 250 KB gepackt (gzip).** Gezählt wird alles, was beim Öffnen sofort geladen wird: HTML, eigene Skripte, Leaflet, proj4. Kartenkacheln und Daten zählen nicht.
   - Stand 2026-12-08: 486 KB. Davon entfallen 283 KB auf `pdf.worker.min.js`, das beim Start als normales Skript mitgeladen wird, obwohl pdf.js den Worker selbst nachlädt, und 87 KB auf pdf.js.
   - Bis das behoben ist, gilt der Deckel `startgroesse_kb` in `scripts/pruefen_deckel.json`.
3. **Selten Gebrauchtes wird erst bei Bedarf geladen.** Dazu gehören pdf.js (erst beim Öffnen eines PDF) und jeder Modus (erst beim ersten Wechsel in den Modus).
4. **Aufbau der Dateien:**
   - `index.html`: nur das Gerüst
   - `kern/`: Karte, Ebenen, Ortssuche, Projektdatei
   - `modi/<name>/`: ein Ordner je Modus
   - `lib/`: Rechenlogik ohne Oberfläche
   - `vendor/`: fremde Bibliotheken
   - Wiederkehrende Oberflächenteile werden einmal als Baustein gebaut.
5. **Datendateien der Actions:** eine Kachel höchstens 1 MB (heute höchstens 0,55 MB). Ein Ordner wird größer als 100 MB → Rückfrage, z. B. stärker vereinfachen.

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
   - die Versionsangabe in `index.html` wurde hochgezählt, wenn `index.html` geändert wurde
10. **Rechenlogik immer mit Tests**, z. B. Entfernungskorrektur, energetische Summe, Koordinatenumrechnung, Bahn-km.
    - Die Logik liegt in `lib/` als reine Funktionen.
    - Tests laufen mit `node --test` ohne Pakete.
11. **Kein ungenutzter Code.** Die Prüfung meldet Funktionen, die nirgends aufgerufen werden. Bekannte Altlasten stehen unter `ungenutzt` in `scripts/pruefen_deckel.json`.
