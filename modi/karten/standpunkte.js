"use strict";
/* Karten: Standpunkte mit Nummer, Name, Notiz, Blickrichtung (Grad, am Handy per Kompass) und UTM-Koordinaten. Setzen per Tipp (Werkzeug „Punkte“ in messen.js)
   oder an der GPS-Position („Standpunkt hier“). Gespeichert im Browser, Export als GPX, KML und CSV (lib/messen.js). */
const SP_KEY="ubue_standpunkte";
let standpunkte=[];
try{ const a=JSON.parse(localStorage.getItem(SP_KEY)); if(Array.isArray(a)) standpunkte=a; }catch(e){}
const spEbene=L.layerGroup();
const spSpeichern=()=>merken(SP_KEY,standpunkte);
const spMitUtm=p=>{ const epsg=p.epsg||msEpsg(L.latLng(p.lat,p.lng)), xy=msUtm(L.latLng(p.lat,p.lng),epsg); return {...p,epsg,ost:xy[0],nord:xy[1]}; };
const spUtmText=p=>{ const u=spMitUtm(p); return `EPSG:${u.epsg} · ${messZahl(u.ost,1)} / ${messZahl(u.nord,1)}`; };

function standpunktNeu(ll,genau){
  const nr=standpunkte.reduce((m,p)=>Math.max(m,p.nr),0)+1;
  standpunkte.push({nr,name:"",notiz:"",lat:+ll.lat.toFixed(7),lng:+ll.lng.toFixed(7),epsg:msEpsg(L.latLng(ll)),zeit:new Date().toISOString().slice(0,19)+"Z",genau:genau||null});
  spSpeichern(); spZeigen();
}
function standpunktWeg(i){ if(i<0) return; standpunkte.splice(i,1); spSpeichern(); spZeigen(); }

const spAbschnitt=document.createElement("section");
spAbschnitt.className="lsek"; spAbschnitt.dataset.k="messen";
spAbschnitt.innerHTML=`<h2>Messen und Standpunkte</h2>${msWerkzeugeHtml}
  <button id="spHier" class="sec" style="margin-top:8px">${sym("map-pin")} Standpunkt hier (GPS)</button>
  <div id="spListe"></div>
  <div class="row" id="spExport"><button class="sec" data-sp="gpx">GPX</button><button class="sec" data-sp="kml">KML</button><button class="sec" data-sp="csv">CSV</button></div>
  <a href="#" id="spAlle" class="link">Alle Standpunkte löschen</a>
  <div class="hint">Strecke und Fläche in UTM (ETRS89) wie im GIS. Standpunkte bleiben in diesem Browser gespeichert; Blick in Grad (0 = Nord), am Handy mit dem Kompass-Knopf (flach halten, Oberkante in Blickrichtung); GPX für GPS-Geräte und Apps, KML für Google Earth, CSV mit UTM-Koordinaten für Excel.</div>`;

function spZeigen(){
  spEbene.clearLayers();
  const c=farbe("marke-mess");
  standpunkte.forEach(p=>{ L.circleMarker([p.lat,p.lng],{pane:"messen",radius:7,color:farbe("weiss"),weight:2,fillColor:c,fillOpacity:1})
    .bindTooltip(String(p.nr),{permanent:true,direction:"right",className:"spNr"})
    .bindPopup(()=>`<b>${p.nr}${p.name?" "+esc(p.name):""}</b>${p.notiz?"<br>"+esc(p.notiz):""}${p.blick!==""&&p.blick!=null?"<br>"+blickText(p.blick):""}<br><span class="hint">${spUtmText(p)}${p.genau?` · GPS ± ${p.genau} m`:""}</span>`)
    .addTo(spEbene);
    if(p.blick!==""&&p.blick!=null){ const w=p.blick*Math.PI/180, d=30;   // Strich 30 m in Blickrichtung
      L.polyline([[p.lat,p.lng],[p.lat+d*Math.cos(w)/111320,p.lng+d*Math.sin(w)/(111320*Math.cos(p.lat*Math.PI/180))]],
        {pane:"messen",color:c,weight:3,interactive:false}).addTo(spEbene); } });
  $("spListe").innerHTML=standpunkte.length?standpunkte.map((p,i)=>`<div class="spZeile" data-i="${i}">
    <div class="row"><b class="spNrL">${p.nr}</b><input type="text" data-f="name" value="${esc(p.name)}" placeholder="Name"><button class="sec fix" data-weg="${i}" aria-label="Standpunkt ${p.nr} löschen">✕</button></div>
    <div class="row"><input type="text" data-f="notiz" value="${esc(p.notiz)}" placeholder="Notiz"><input data-f="blick" class="spBlick" type="number" min="0" max="359" inputmode="numeric" value="${p.blick??""}" placeholder="Blick °" aria-label="Blickrichtung in Grad">${spMitKompass?`<button class="sec fix" data-kompass="${i}" aria-label="Blickrichtung mit Kompass messen">${sym("compass")}</button>`:""}</div>
    <a href="#" class="hint spHin" data-hin="${i}">${spUtmText(p)}${p.genau?` · GPS ± ${p.genau} m`:""}</a></div>`).join("")
    :`<div class="hint">Noch keine Standpunkte.</div>`;
  $("spExport").style.display=$("spAlle").style.display=standpunkte.length?"":"none";
}
$("side").addEventListener("input",e=>{ const z=e.target.closest(".spZeile"), f=e.target.dataset.f; if(!z||!f) return;
  const v=e.target.value; standpunkte[+z.dataset.i][f]=f==="blick"&&v!==""?((Math.round(+v)%360)+360)%360:v; spSpeichern(); });
$("side").addEventListener("change",e=>{ if(e.target.closest(".spZeile")) spZeigen(); });   // Beschriftung in der Karte nachziehen
$("side").addEventListener("click",e=>{
  const w=e.target.closest("[data-weg]"), h=e.target.closest("[data-hin]"), x=e.target.closest("[data-sp]"), k=e.target.closest("[data-kompass]");
  if(w) standpunktWeg(+w.dataset.weg);
  if(h){ e.preventDefault(); const p=standpunkte[+h.dataset.hin]; if(isMob()) closeSheet(); map.setView([p.lat,p.lng],Math.max(map.getZoom(),17)); }
  if(x) spExport(x.dataset.sp);
  if(k) spKompass(+k.dataset.kompass);
});
/* Kompass (nur Touch-Geräte): Handy flach halten, Oberkante in Blickrichtung; nimmt den 5. Messwert, damit er sich beruhigt.
   iOS liefert webkitCompassHeading (nach Freigabe), Android deviceorientationabsolute (alpha gegen den Uhrzeigersinn). */
const spMitKompass="DeviceOrientationEvent" in window&&matchMedia("(pointer:coarse)").matches;
async function spKompass(i){
  const D=window.DeviceOrientationEvent;
  if(D.requestPermission){ let ok=false; try{ ok=await D.requestPermission()==="granted"; }catch(e){}
    if(!ok){ status("Kompass nicht freigegeben.","warn",4000); return; } }
  const art="ondeviceorientationabsolute" in window?"deviceorientationabsolute":"deviceorientation";
  let n=0;
  const h=e=>{ const g=e.webkitCompassHeading!=null?e.webkitCompassHeading:e.absolute&&e.alpha!=null?360-e.alpha:null;
    if(g==null||++n<5) return;
    aus(); const w=Math.round(g+(screen.orientation?.angle||0))%360;
    standpunkte[i].blick=w; spSpeichern(); spZeigen(); status(`Standpunkt ${standpunkte[i].nr}: ${blickText(w)} (Kompass, magnetisch).`,"ok",4000); };
  const t=setTimeout(()=>{ aus(); status("Kein Kompass im Gerät oder keine Messwerte.","warn",4000); },3000);
  const aus=()=>{ clearTimeout(t); window.removeEventListener(art,h); };
  window.addEventListener(art,h);
}
function spExport(art){
  const s=standpunkte.map(spMitUtm), d=new Date(), tag=String(d.getFullYear()).slice(2)+String(d.getMonth()+1).padStart(2,"0")+String(d.getDate()).padStart(2,"0");
  const [text,typ]=art==="gpx"?[standpunkteGpx(s),"application/gpx+xml"]:art==="kml"?[standpunkteKml(s),"application/vnd.google-earth.kml+xml"]
    :["﻿"+standpunkteCsv(s),"text/csv"];   // BOM, damit Excel die Umlaute richtig liest
  download(new Blob([text],{type:typ}),`${tag}_standpunkte.${art}`);
}
spAbschnitt.querySelector("#spAlle").onclick=e=>{ e.preventDefault(); if(confirm(`Alle ${standpunkte.length} Standpunkte löschen?`)){ standpunkte=[]; spSpeichern(); spZeigen(); } };
/* „Standpunkt hier“: GPS-Position; ist GPS noch aus, einschalten und den ersten Standort nehmen */
let spWartet=false;
spAbschnitt.querySelector("#spHier").onclick=()=>{
  if(gpsPos){ standpunktNeu(gpsPos,gpsPos.genau); status(`Standpunkt ${standpunkte[standpunkte.length-1].nr} gesetzt (± ${gpsPos.genau} m).`,"ok",4000); return; }
  spWartet=true; if(!gpsAn) gpsStart();
};
map.on("gps",()=>{ if(spWartet){ spWartet=false; $("spHier").click(); } });
