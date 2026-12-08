# Hinweise für Claude

## Arbeitsweise mit Git und Pull Requests

- **Vor jeder Änderung und vor jeder Auskunft zum Stand prüfen, ob der letzte Pull Request gemergt ist.**
  - Offene und zuletzt geschlossene PRs: `gh api "repos/MaHa9509/plan-einpassen/pulls?state=all&per_page=5"`
  - Was auf dem Arbeitsbranch noch nicht in `main` ist: `git fetch origin main && git log --oneline origin/main..HEAD`
- Neue Änderungen immer auf dem aktuellen `main` aufbauen (`git merge --ff-only origin/main`, ohne Force-Push).
- Ist der letzte PR schon gemergt, gehören neue Commits in einen **neuen** PR. Dem Nutzer sagen, welche Änderungen noch in keinem PR liegen.
- Bei jeder Änderung an `index.html` die Versionsangabe im Kopf („Version JJJJ-MM-TT x“, zweimal vorhanden) hochzählen, damit der Nutzer sieht, welcher Stand online ist.
- README anpassen, wenn sich die Bedienung ändert.

## Projekt

- Das Tool steckt in `index.html` (Leaflet, proj4, pdf.js über cdnjs), die Landesdienste in `dienste/laender.js` (Inhalt muss gültiges JSON bleiben). Kein Build-Schritt.
- Die Handy-Ansicht (`@media (max-width:820px)`, untere Leiste `#mobbar`) und die PC-Ansicht (klappbare Schritte, Werkzeugleiste `#toolbar`) bei Änderungen beide prüfen.
- `bahnkm/`, `bahngleise/` und `grenzen/` werden von der GitHub Action „Bahnkilometer aktualisieren“, `dienste/status.json` von „Kartendienste prüfen“ erzeugt und direkt nach `main` committet: nicht von Hand ändern. Vor eigenen Änderungen deshalb immer erst `main` nachziehen.
- Antworten an den Nutzer auf Deutsch, per Du.
