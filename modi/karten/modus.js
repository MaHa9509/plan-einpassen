"use strict";
/* Karten: alle Grundkarten und Ebenen (Luftbilder, basemap.de, OSM, TopPlus, Straßen, Bahn, Flurstücke) und Schutzgebiete zum Anschauen.
   Vorab angemeldet, die Dateien werden erst beim ersten Öffnen geladen. */
modusAnmelden({id:"karten", titel:"Karten", symbol:"map", dateien:["css/karten.css","kern/bild.js","dienste/schutzgebiete.js","dienste/schutz_laender.js","lib/schutz.js","modi/karten/schutzlaender.js","modi/karten/schutz.js","modi/karten/ablauf.js","modi/karten/ausschnitt.js"]});
