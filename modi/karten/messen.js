"use strict";
/* Karten: Strecke und Fläche messen, Standpunkte setzen (Werkzeuge im Seitenfeld, Handy: „Messen“).
   Solange ein Werkzeug läuft, gehören Klicks in die Karte ihm (klickWerkzeug in kern/karte.js), über der Karte steht
   eine Leiste mit Ergebnis, „Zurück“ und „Fertig“. Gerechnet wird in UTM (ETRS89) wie im GIS (lib/messen.js). */

/* UTM-Zone: die des Bundeslands am Punkt, sonst nach Länge (bis 12° Ost Zone 32) */
const msEpsg=ll=>{ const k=landAt(L.latLng(ll)); return k&&LAENDER[k]?LAENDER[k].epsg:(ll.lng<12?25832:25833); };
const msUtm=(ll,epsg)=>proj4("EPSG:4326","EPSG:"+epsg,[ll.lng,ll.lat]);

let msWerkzeug="", msLaeuft=false, msPunkte=[], msEpsgAktiv=25832, msPruefen=false;   // msLaeuft: nimmt Klicks an; nach „Fertig“ bleibt das Ergebnis stehen
// msPruefen: „Baufeld prüfen“ (pruefen.js), Puffer schon beim Zeichnen wählbar, „Fertig“ heißt „Prüfen“ und prüft gleich
const msEbene=L.layerGroup();

const msLeiste=document.createElement("div");
msLeiste.id="msLeiste";
msLeiste.innerHTML=`<span id="msText"></span><button id="msZurueck" class="sec fix">${sym("undo-2")} Zurück</button>
  <select id="msPuffer" aria-label="Puffer">${[0,50,100,300].map(m=>`<option value="${m}"${m===50?" selected":""}>Puffer ${m} m</option>`).join("")}</select>
  <button id="msSetzen" class="sec fix">${sym("plus")} Punkt setzen</button><button id="msBetroffen" class="sec fix">Betroffenheit</button><button id="msFertig" class="fix">Fertig</button>`;
$("mapwrap").appendChild(msLeiste);
/* Touch: Fadenkreuz in der Kartenmitte, „Punkt setzen“ setzt dort genau (der Finger verdeckt sonst die Stelle) */
const msMitte=document.createElement("div"); msMitte.id="msMitte"; msMitte.innerHTML=sym("plus"); $("mapwrap").appendChild(msMitte);
L.DomEvent.disableClickPropagation(msLeiste);

const msWerkzeugeHtml=`<div class="row msWahl">
  <button class="sec" data-ms="strecke">${sym("spline")} Strecke</button>
  <button class="sec" data-ms="flaeche">${sym("pentagon")} Fläche</button>
  <button class="sec" data-ms="punkt">${sym("map-pin")} Punkte</button></div>`;

function msZeichnen(){
  msEbene.clearLayers();
  const c=farbe("marke-mess"), p=msPunkte;
  if(msWerkzeug==="flaeche"&&p.length>2) L.polygon(p,{pane:"messen",color:c,weight:3,fillOpacity:.15,interactive:false}).addTo(msEbene);
  else if(p.length>1) L.polyline(p,{pane:"messen",color:c,weight:3,interactive:false}).addTo(msEbene);
  p.forEach(q=>L.circleMarker(q,{pane:"messen",radius:5,color:farbe("weiss"),weight:2,fillColor:c,fillOpacity:1,interactive:false}).addTo(msEbene));
  const xy=p.map(q=>msUtm(q,msEpsgAktiv));
  let t;
  if(msWerkzeug==="strecke") t=p.length<2?"Strecke: Punkte antippen":`Strecke: <b>${messLaengeText(messLaenge(xy))}</b>`
    +(p.length>2?` <span class="hint">(letzte Teilstrecke ${messLaengeText(messLaenge(xy.slice(-2)))})</span>`:"");
  else if(msWerkzeug==="flaeche") t=p.length<3?"Fläche: Eckpunkte antippen":`Fläche: <b>${messFlaecheText(messFlaeche(xy))}</b>`
    +` <span class="hint">Umfang ${messLaengeText(messLaenge(xy.concat([xy[0]])))}</span>`;
  else t=`Standpunkte: Stelle antippen <span class="hint">(${standpunkte.length} gesetzt)</span>`;
  $("msText").innerHTML=t;
  $("msZurueck").disabled=msWerkzeug==="punkt"?!standpunkte.length:!p.length;
  $("msZurueck").style.display=msLaeuft?"":"none";
  const mitte=msLaeuft&&TOUCH; $("msSetzen").style.display=mitte?"":"none"; msMitte.style.display=mitte?"block":"none";
  const bt=!msLaeuft&&msWerkzeug==="flaeche"&&p.length>2; $("msBetroffen").style.display=bt?"":"none";
  $("msPuffer").style.display=bt||(msPruefen&&msLaeuft)?"":"none"; $("msFertig").textContent=msLaeuft?(msPruefen?"Prüfen":"Fertig"):"Schließen";
}
/* Werkzeug ein (Name) oder aus (""); ein neues Werkzeug beginnt eine neue Messung */
function msStart(w){
  if(msWerkzeug===w&&msLaeuft) w="";
  msWerkzeug=w; msLaeuft=!!w; msPruefen=false; klickWerkzeug=w?"messen":""; msPunkte=[];
  document.querySelectorAll("[data-ms]").forEach(b=>b.classList.toggle("on",b.dataset.ms===w));
  msLeiste.classList.toggle("an",!!w); map.getContainer().classList.toggle("msKreuz",!!w);
  if(w){ msEbene.addTo(map); map.closePopup(); if(isMob()) closeSheet(); msZeichnen(); }
  else msEbene.clearLayers();
}
function msPunkt(ll){
  if(modusAktiv!=="karten"||!msLaeuft) return;
  if(msWerkzeug==="punkt"){ standpunktNeu(ll); msZeichnen(); return; }
  if(!msPunkte.length) msEpsgAktiv=msEpsg(ll);   // eine Zone je Messung
  msPunkte.push(ll); msZeichnen();
}
map.on("click",e=>msPunkt(e.latlng));
$("msSetzen").onclick=()=>msPunkt(map.getCenter());
$("msZurueck").onclick=()=>{ if(msWerkzeug==="punkt") standpunktWeg(standpunkte.length-1); else msPunkte.pop(); msZeichnen(); };
$("msFertig").onclick=()=>{
  if(!msLaeuft||msWerkzeug==="punkt"||msPunkte.length<2) return msStart("");
  msLaeuft=false; klickWerkzeug=""; map.getContainer().classList.remove("msKreuz");   // Ergebnis bleibt stehen, bis „Schließen“
  document.querySelectorAll("[data-ms]").forEach(b=>b.classList.remove("on")); msZeichnen();
  if(msPruefen&&msWerkzeug==="flaeche"&&msPunkte.length>2) $("msBetroffen").click();
};
/* Betroffenheit der Fläche: Teile erst beim ersten Klick laden (modi/karten/betroffen.js) */
$("msBetroffen").onclick=async()=>{
  try{ for(const d of ["lib/betroffen.js","modi/karten/betroffen.js"]) await skriptLaden(d+"?v="+VERSION); }
  catch(e){ return status("Prüfung nicht verfügbar. Seite neu laden.","err",6000); }
  betroffenheitPruefen(msPunkte.slice(),+$("msPuffer").value,messFlaecheText(messFlaeche(msPunkte.map(q=>msUtm(q,msEpsgAktiv)))));
};
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&msWerkzeug) msStart(""); });
document.addEventListener("click",e=>{ const b=e.target.closest("[data-ms]"); if(b) msStart(b.dataset.ms); });
