"use strict";
/* Karten: eigener Standort live (GPS des Geräts) als Knopf unter +/− (am Handy unten rechts, ohne +/−).
   1. Tipp: Standort zeigen, Karte folgt. Karte verschieben: folgt nicht mehr (Knopf zeigt das). 2. Tipp: wieder folgen.
   Tipp, während die Karte folgt: aus. GPS läuft nur im Modus Karten und pausiert, solange die Seite im Hintergrund ist.
   gpsPos: letzte Position {lat, lng, genau} für „Standpunkt hier“ (modi/karten/standpunkte.js). */
let gpsWatch=null, gpsFolgen=false, gpsPos=null, gpsAn=false, gpsSelbst=false;   // gpsSelbst: Kartenbewegung durch das GPS selbst
map.createPane("messen").style.zIndex=615;   // eigene Ebene: overlay/marker-pane sind außerhalb der Georeferenzierung ausgeblendet
const gpsEbene=L.layerGroup();
const gpsKreis=L.circle([0,0],{pane:"messen",radius:1,color:farbe("marke-gps"),weight:1,fillOpacity:.12,interactive:false}).addTo(gpsEbene);
const gpsPunkt=L.circleMarker([0,0],{pane:"messen",radius:8,color:farbe("weiss"),weight:3,fillColor:farbe("marke-gps"),fillOpacity:1,interactive:false}).addTo(gpsEbene);

const GpsKnopf=L.Control.extend({options:{position:"topleft"},
  onAdd(){ const d=L.DomUtil.create("div","leaflet-bar gpsBar"), a=L.DomUtil.create("a","",d);
    a.href="#"; a.id="gpsKnopf"; a.title="Eigener Standort (GPS)"; a.setAttribute("role","button"); a.innerHTML=sym("locate");
    L.DomEvent.disableClickPropagation(d); L.DomEvent.on(a,"click",e=>{ L.DomEvent.preventDefault(e); gpsTipp(); });
    return d; }});
const gpsKnopf=new GpsKnopf();

function gpsKnopfZeigen(){ const a=$("gpsKnopf"); if(!a) return;
  a.innerHTML=sym(gpsAn&&gpsFolgen?"locate-fixed":"locate"); a.classList.toggle("an",gpsAn);
  a.title=!gpsAn?"Eigener Standort (GPS)":gpsFolgen?"GPS ausschalten":"Wieder dem Standort folgen"; }
function gpsTipp(){
  if(!gpsAn){ gpsStart(); return; }
  if(!gpsFolgen){ gpsFolgen=true; if(gpsPos) map.setView([gpsPos.lat,gpsPos.lng],Math.max(map.getZoom(),17)); gpsKnopfZeigen(); return; }
  gpsStopp(true);
}
function gpsStart(){
  if(!navigator.geolocation){ status("Standort in diesem Browser nicht verfügbar.","warn",6000); return; }
  if(!window.isSecureContext){ status("Standort nur über eine sichere Verbindung (https) verfügbar.","warn",6000); return; }
  gpsAn=true; gpsFolgen=true; gpsKnopfZeigen(); status("Standort wird gesucht …","info");
  gpsWatch=navigator.geolocation.watchPosition(gpsNeu,gpsFehler,{enableHighAccuracy:true,maximumAge:2000,timeout:20000});
}
function gpsStopp(ganz){
  if(gpsWatch!==null) navigator.geolocation.clearWatch(gpsWatch); gpsWatch=null;
  if(ganz){ gpsAn=false; gpsFolgen=false; gpsPos=null; map.removeLayer(gpsEbene); }
  gpsKnopfZeigen();
}
function gpsNeu(p){
  const erst=!gpsPos, ll=[p.coords.latitude,p.coords.longitude];
  gpsPos={lat:ll[0],lng:ll[1],genau:Math.round(p.coords.accuracy)};
  gpsKreis.setLatLng(ll).setRadius(p.coords.accuracy); gpsPunkt.setLatLng(ll);
  if(!map.hasLayer(gpsEbene)) gpsEbene.addTo(map);
  if(erst) status(`Standort auf ± ${gpsPos.genau} m genau.`,"ok",3000);
  map.fire("gps");   // z. B. für „Standpunkt hier“
  if(gpsFolgen){ gpsSelbst=true; map.setView(ll,erst?Math.max(map.getZoom(),17):map.getZoom()); gpsSelbst=false; }
}
function gpsFehler(e){
  const t=e.code===1?"Standort nicht freigegeben. In den Einstellungen des Browsers erlauben."
    :e.code===3?"Kein Standort gefunden. Unter freiem Himmel noch einmal versuchen.":"Standort gerade nicht verfügbar.";
  status(t,"warn",8000); if(e.code===1) gpsStopp(true);
}
/* Verschiebt der Nutzer die Karte, folgt sie nicht mehr */
map.on("dragstart",()=>{ if(gpsAn&&gpsFolgen&&!gpsSelbst){ gpsFolgen=false; gpsKnopfZeigen(); } });
document.addEventListener("visibilitychange",()=>{
  if(!gpsAn||modusAktiv!=="karten") return;
  if(document.hidden) gpsStopp(false);
  else if(gpsWatch===null) gpsWatch=navigator.geolocation.watchPosition(gpsNeu,gpsFehler,{enableHighAccuracy:true,maximumAge:2000,timeout:20000});
});
/* Start und Ende des Modus Karten (modi/karten/ablauf.js) */
function gpsModus(an){ if(an) gpsKnopf.setPosition(isMob()?"bottomright":"topleft").addTo(map); else { gpsStopp(true); gpsKnopf.remove(); } }
