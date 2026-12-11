"use strict";
/* Georeferenzierung (bisher „Plan einpassen“) als Modus anmelden.
   Die Dateien dieses Modus werden vorerst immer beim Start geladen, weil Teile des Kerns (Bundesland nach Planmitte,
   Tastatur, Klicks in der Karte) noch direkt auf sie zugreifen. In anderen Modi bleibt der Plan erhalten,
   ist aber ausgeblendet (css/basis.css) und reagiert nicht auf Klicks und Tasten. */
modusAnmelden({id:"georef", titel:"Georeferenzierung", symbol:"triangle-right",
  aufgabe:"Plan einpassen", beschreibung:"Lageplan oder PDF auf Luftbild und Flurstücke legen, als GeoTIFF für QGIS oder KMZ speichern.",
  karten:{grund:["amtlich","esri","basemap","basemapgrau"], ebenen:["bahn","km","flurstuecke"]},   // Luftbild und basemap.de (amtlich, lagegleich) für Passpunkte, Flurstücke, Bahn zum Abgleich der km
  start(){ redraw(); },
  ende(){ if(gcpMode) setGcpMode(false); if(pinMode) setPinMode(false); closeSheet(); }
});
