"use strict";
/* Karten: Abschnitt „Prüfen“ (am Handy Blatt „Prüfen“ mit Messen). Baufeld zeichnen und auf Betroffenheit prüfen (messen.js, betroffen.js),
   Steckbrief für eine angeklickte oder lang gedrückte Stelle oder für den eigenen Standort (steckbrief.js, gps.js). */
const pfAbschnitt=document.createElement("section");
pfAbschnitt.className="lsek"; pfAbschnitt.dataset.k="pruefen";
pfAbschnitt.innerHTML=`<h2>Prüfen</h2>
  <button id="pfBaufeld">${sym("pentagon")} Baufeld prüfen</button>
  <div class="row"><button id="pfStelle" class="sec">${sym("crosshair")} Stelle prüfen</button>
  <button id="pfHier" class="sec">${sym("locate")} Hier prüfen</button></div>
  <div class="hint">Baufeld: Eckpunkte setzen, Puffer wählen, „Prüfen“ fragt alle Schutzgebiete und Restriktionen ab. Stelle und Hier (GPS): Steckbrief für den Bericht.</div>`;
kaSeite.insertBefore(pfAbschnitt,kaGebiete);
$("pfBaufeld").onclick=()=>{ msStart("flaeche"); msPruefen=true; msZeichnen(); };
$("pfStelle").onclick=()=>sbWerkzeug(true);
$("pfHier").onclick=()=>{
  if(isMob()) closeSheet();
  if(gpsPos) return steckbriefErstellen(L.latLng(gpsPos.lat,gpsPos.lng));
  map.once("gps",()=>steckbriefErstellen(L.latLng(gpsPos.lat,gpsPos.lng)));
  if(!gpsAn) gpsStart();
};
/* Langes Drücken (Handy) bzw. rechte Maustaste: Steckbrief für diese Stelle, solange kein Werkzeug läuft */
map.on("contextmenu",e=>{ if(modusAktiv==="karten"&&!klickWerkzeug) steckbriefErstellen(e.latlng); });
