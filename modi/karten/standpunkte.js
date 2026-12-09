"use strict";
/* Karten: Standpunkte mit Nummer, Name, Notiz und UTM-Koordinaten. Setzen per Tipp (Werkzeug „Punkte“ in messen.js)
   oder an der GPS-Position („Standpunkt hier“). Gespeichert im Browser, Export als GPX, KML und CSV (lib/messen.js). */
const SP_KEY="ubue_standpunkte";
let standpunkte=[];
try{ const a=JSON.parse(localStorage.getItem(SP_KEY)); if(Array.isArray(a)) standpunkte=a; }catch(e){}
const spEbene=L.layerGroup();
const spSpeichern=()=>{ try{ localStorage.setItem(SP_KEY,JSON.stringify(standpunkte)); }catch(e){} };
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
  <div class="hint">Strecke und Fläche in UTM (ETRS89) wie im GIS. Standpunkte bleiben in diesem Browser gespeichert; GPX für GPS-Geräte und Apps, KML für Google Earth, CSV mit UTM-Koordinaten für Excel.</div>`;

function spZeigen(){
  spEbene.clearLayers();
  const c=farbe("marke-mess");
  standpunkte.forEach(p=>{ L.circleMarker([p.lat,p.lng],{pane:"messen",radius:7,color:farbe("weiss"),weight:2,fillColor:c,fillOpacity:1})
    .bindTooltip(String(p.nr),{permanent:true,direction:"right",className:"spNr"})
    .bindPopup(()=>`<b>${p.nr}${p.name?" "+esc(p.name):""}</b>${p.notiz?"<br>"+esc(p.notiz):""}<br><span class="hint">${spUtmText(p)}${p.genau?` · GPS ± ${p.genau} m`:""}</span>`)
    .addTo(spEbene); });
  $("spListe").innerHTML=standpunkte.length?standpunkte.map((p,i)=>`<div class="spZeile" data-i="${i}">
    <div class="row"><b class="spNrL">${p.nr}</b><input data-f="name" value="${esc(p.name)}" placeholder="Name"><button class="sec fix" data-weg="${i}" aria-label="Standpunkt ${p.nr} löschen">✕</button></div>
    <input data-f="notiz" value="${esc(p.notiz)}" placeholder="Notiz">
    <a href="#" class="hint spHin" data-hin="${i}">${spUtmText(p)}${p.genau?` · GPS ± ${p.genau} m`:""}</a></div>`).join("")
    :`<div class="hint">Noch keine Standpunkte.</div>`;
  $("spExport").style.display=$("spAlle").style.display=standpunkte.length?"":"none";
}
$("side").addEventListener("input",e=>{ const z=e.target.closest(".spZeile"), f=e.target.dataset.f; if(!z||!f) return;
  standpunkte[+z.dataset.i][f]=e.target.value; spSpeichern(); });
$("side").addEventListener("change",e=>{ if(e.target.closest(".spZeile")) spZeigen(); });   // Beschriftung in der Karte nachziehen
$("side").addEventListener("click",e=>{
  const w=e.target.closest("[data-weg]"), h=e.target.closest("[data-hin]"), x=e.target.closest("[data-sp]");
  if(w) standpunktWeg(+w.dataset.weg);
  if(h){ e.preventDefault(); const p=standpunkte[+h.dataset.hin]; if(isMob()) closeSheet(); map.setView([p.lat,p.lng],Math.max(map.getZoom(),17)); }
  if(x) spExport(x.dataset.sp);
});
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
