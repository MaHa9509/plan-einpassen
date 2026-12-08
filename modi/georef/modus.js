"use strict";
/* Georeferenzierung (bisher „Plan einpassen“) als Modus anmelden.
   Die Dateien dieses Modus werden vorerst immer beim Start geladen, weil Teile des Kerns (Bundesland nach Planmitte,
   Tastatur, Klicks in der Karte) noch direkt auf sie zugreifen. Das wird beim Einbau weiterer Modi schrittweise entflochten. */
modusAnmelden({id:"georef", titel:"Georeferenzierung", symbol:"📐"});
