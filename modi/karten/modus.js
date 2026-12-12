"use strict";
/* Karten: alle Grundkarten und Ebenen (Luftbilder, basemap.de, OSM, TopPlus, Straßen, Bahn, Flurstücke) und Schutzgebiete zum Anschauen.
   Vorab angemeldet, die Dateien werden erst beim ersten Öffnen geladen. */
modusAnmelden({id:"karten", titel:"Karten", symbol:"map",
  aufgabe:"Schutzgebiete prüfen", beschreibung:"Schutzgebiete und Restriktionen am Baufeld, Luftbild und Flurstücke, dazu Messen, Standpunkte und GPS.", dateien:["css/karten.css","kern/bild.js","dienste/schutzgebiete.js","dienste/schutz_laender.js","lib/schutz.js","modi/karten/schutzlaender.js","modi/karten/schutz.js","modi/karten/legende.js","lib/messen.js","modi/karten/gps.js","modi/karten/messen.js","modi/karten/standpunkte.js","modi/karten/plaene.js","modi/karten/ablauf.js","modi/karten/ausschnitt.js","lib/bauzeiten.js","lib/steckbrief.js","modi/karten/steckbrief.js","modi/karten/pruefen.js"]});
