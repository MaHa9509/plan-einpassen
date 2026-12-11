# Hinweise für Claude

## Arbeitsweise mit Git und Pull Requests

- **Vor jeder Änderung und vor jeder Auskunft zum Stand prüfen, ob der letzte Pull Request gemergt ist.**
  - Offene und zuletzt geschlossene PRs: `gh api "repos/MaHa9509/plan-einpassen/pulls?state=all&per_page=5"`
  - Was auf dem Arbeitsbranch noch nicht in `main` ist: `git fetch origin main && git log --oneline origin/main..HEAD`
- Neue Änderungen immer auf dem aktuellen `main` aufbauen (`git merge --ff-only origin/main`, ohne Force-Push).
- Ist der letzte PR schon gemergt, gehören neue Commits in einen **neuen** PR. Dem Nutzer sagen, welche Änderungen noch in keinem PR liegen.
- Bei jeder Änderung an der App (`index.html`, `css/`, `kern/`, `modi/`, `lib/`) die Versionsangabe in `index.html` hochzählen: „Version JJJJ-MM-TT x“ (zweimal) und alle `?v=JJJJ-MM-TTx` (gegen veraltete Dateien im Browser-Zwischenspeicher). Die Prüfung achtet darauf.
- README anpassen, wenn sich die Bedienung ändert.
- **Erst ein Vorschlag, dann umsetzen.** Vor jeder Änderung beschreiben, was geändert wird und wie, bei mehreren Wegen mit Empfehlung. Erst nach ausdrücklicher Bestätigung Dateien ändern, committen oder pushen. Fragen beantworten und Ursachen untersuchen geht ohne Bestätigung.
- Offene Fragen über das Auswahlfenster (AskUserQuestion) stellen, Empfehlung zuerst.
- **Nie selbst mergen.** PR-Link schicken, der Nutzer merged.
- **Der PR-Link steht immer ganz am Ende der Antwort** (letzte Zeile), auch wenn nur auf einen offenen PR verwiesen wird.
- Neue Entscheidungen in `docs/entscheidungen/` einarbeiten (aktuellen Stand ändern, nicht nur anhängen).

## Zusammenarbeit (so hat es sich bewährt)

- Ablauf je Paket:
  1. PR-Stand prüfen (siehe oben).
  2. Vorschlag: Was, wie, warum, mit Empfehlung und Platz-Check.
  3. Der Nutzer entscheidet im Auswahlfenster.
  4. Umsetzen und testen: Playwright am PC und am Handy mit Bildschirmfotos, Rechenteil mit `node --test`, Georeferenzierung gegen den alten Stand auf ungewollte Änderungen vergleichen.
  5. Doku nachziehen (README, `KONZEPT.md`, `docs/entscheidungen/`), `pruefen.py`, Commit, PR. Im PR stehen „Was ändert sich“ und „Geprüft“.
- Antworten: Ergebnis zuerst, dann kurze Begründung; Fachbegriffe nicht erklären, Rechtsgrundlagen mit Paragraf.
- Bei längerer Arbeit kurze Zwischenstände („mache gerade …“).
- Externe Dienste sind in der Sandbox gesperrt, Netzwerk und Umgebung bleiben unverändert. Dienste prüft nur die Action „Kartendienste prüfen“. Nach einem Merge, der Dienste betrifft, startet Claude sie selbst
  (`gh api -X POST repos/MaHa9509/plan-einpassen/actions/workflows/kartendienste.yml/dispatches -f ref=main`), wertet den Lauf aus und schlägt Korrekturen vor.
- Ist ein PR noch offen, kommt eine kleine Ergänzung nach Rückfrage mit hinein; sonst ein neuer PR.
- Ideen des Nutzers, auch nebenbei genannte, kommen in `IDEEN.md`; beschlossene wandern in den Fahrplan in `KONZEPT.md`.
- Aussehen nach `docs/entscheidungen/design.md` (wird gemeinsam erarbeitet), Aufbau der Bedienung nach `gestaltung.md`.

## Projekt

- Kein Build-Schritt. `index.html` ist nur das Gerüst und lädt die Skripte der Reihe nach (einfache Skripte mit gemeinsamen globalen Namen, keine Module):
  - `kern/`: Karte, Ebenen, Länderdienste und Grenzen, Bahn, Gleis-Info, Suche, Modus-Verwaltung (`kern/modi.js`), Karte als Bild (`kern/bild.js`), Start (`kern/start.js`)
  - `modi/georef/`: Georeferenzierung (Schritte, Plan, Passpunkte, Entzerrung, Laden, Projekt, Export); meldet sich in `modus.js` an
  - `modi/laerm/`: Lärmmessung (Daten, Karte, Seitenfeld, A4-Blatt, Export, Ablauf), Rechnung in `lib/laerm.js`; nur `modus.js` lädt beim Start, der Rest beim ersten Öffnen
  - `modi/karten/`: Karten (alle Grundkarten und Ebenen, Schutzgebiete und Restriktionen in `schutz.js` mit `dienste/schutzgebiete.js` und `lib/schutz.js`, Übersicht „Was geht in welchem Bundesland“ in `uebersicht.js` mit `lib/laenderstand.js`); welche Karten ein Modus anbietet, regelt `kern/kartenwahl.js`
  - `lib/`: Rechenteil ohne Karte, mit Tests in `tests/`
  - `css/`, `vendor/` (Leaflet, proj4, pdf.js, Lucide-Symbole lokal; pdf.js wird erst beim Öffnen eines PDF geladen)
  - Landesdienste in `dienste/laender.js`, Schutzgebiete und Restriktionen (BfN, BfG, BGR) in `dienste/schutzgebiete.js`, die der Länder in `dienste/schutz_laender.js` (Inhalt muss gültiges JSON bleiben)
- Die Handy-Ansicht (`css/handy.css`, untere Leiste `#mobbar`) und die PC-Ansicht (klappbare Schritte, Werkzeugleiste `#toolbar`) bei Änderungen beide prüfen.
- `bahnkm/`, `bahngleise/` und `grenzen/` werden von der GitHub Action „Bahnkilometer aktualisieren“, `dienste/status.json` von „Kartendienste prüfen“ erzeugt und direkt nach `main` committet: nicht von Hand ändern. Vor eigenen Änderungen deshalb immer erst `main` nachziehen.
- Ziel ist **UBÜ Maps** mit umschaltbaren Modi (Georeferenzierung, Lärmmessung, Schutzgebiete): Konzept in `KONZEPT.md`.
- Antworten an den Nutzer auf Deutsch, per Du.

## Entwicklungsregeln (Details: `docs/entscheidungen/technik.md` und `gestaltung.md`)

- Bei Codeänderungen nach Ponytail arbeiten, Stufe full (`.claude/skills/ponytail/SKILL.md`): kleinste vollständige Änderung, nichts auf Vorrat. Die Schlusszeile „was nicht geprüft wurde, Risiko“ steht vor dem PR-Link, der bleibt die letzte Zeile. Der Ablauf „erst Vorschlag, dann umsetzen“ gilt weiter.
- Dateien höchstens 300 Zeilen, Startgröße höchstens 250 KB gepackt. Altlasten mit Deckel in `scripts/pruefen_deckel.json`, der nur sinken darf.
- Neuer Code in neue Dateien (`kern/`, `modi/<name>/`, `lib/`), nicht in `index.html`. Selten Gebrauchtes erst bei Bedarf laden (`skriptLaden()`, neue Modi über `dateien` in `modusAnmelden`).
- Fremde Bibliotheken nur lokal unter `vendor/`, neue nur nach Rückfrage. Keine Schlüssel im Repo.
- Rechenlogik als reine Funktionen in `lib/` mit Tests in `tests/*.test.js` (`node --test tests/*.test.js`). Kein ungenutzter Code.
- Vor dem Commit `python3 scripts/pruefen.py --basis origin/main`. Die Action „Prüfen“ macht dasselbe bei jedem PR.
- Aussehen: `docs/entscheidungen/design.md`. Farben nur in `css/farben.css` (CSS `var(--…)`, JS `farbe("…")`), Schriftgrößen nur in `css/schrift.css` (`var(--schrift…)`, rem), Ecken nur in `css/masse.css` (`var(--ecke…)`), Abstände auf dem 4-px-Raster, Symbole nur über `sym("…")` aus `vendor/lucide-1.89.0/symbole.js` (keine Emoji), Texte neutral im Infinitiv ohne „Bitte“ und Anrede; die Prüfung achtet darauf. Handy und PC auch mit 150 % Browserschrift prüfen. Oberfläche: Karte vor Werkzeugen, eine Hauptaktion je Ansicht, Neues zuerst ins ⋯, „einer rein, einer raus“, Platz-Check in jedem Vorschlag.
