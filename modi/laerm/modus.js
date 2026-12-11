"use strict";
/* Lärmmessung (bisher eigenes Tool „Lageplan Baulärmmessung“) vorab anmelden. Die Dateien werden erst beim ersten Öffnen geladen. */
modusAnmelden({id:"laerm", titel:"Lärmmessung", symbol:"volume-2",
  aufgabe:"Lärm messen", beschreibung:"Messpunkte und Immissionsorte in den Lageplan setzen, als A4-Blatt für das Messprotokoll.", dateien:["css/laerm.css","kern/bild.js","lib/laerm.js","modi/laerm/daten.js","modi/laerm/karte.js",
  "modi/laerm/seite.js","modi/laerm/blatt.js","modi/laerm/export.js","modi/laerm/ablauf.js"]});
