"use strict";
/* Start, nachdem alle beim Öffnen gebrauchten Dateien geladen sind: Modus wählen */
modusStart();
if(!MODI[location.hash.slice(1)]&&!startAus()) startseiteZeigen();   // Startseite nur ohne Adresse eines Modus (kern/startseite.js)
