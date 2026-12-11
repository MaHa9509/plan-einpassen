"use strict";
/* Ortssuche */
/* ======================= Suche / Ort ======================= */
let ortAuto=true;
$("ort").addEventListener("input",()=>{ ortAuto=false; updateFn(); });
function placeName(a){ return a.city||a.town||a.village||a.municipality||a.suburb||a.county||""; }
function applyAddress(a){
  if(!a) return;
  const iso=(a["ISO3166-2-lvl4"]||"").replace("DE-","");
  if(LAENDER[iso]) setLand(iso);
  const p=placeName(a); if(p&&(ortAuto||!$("ort").value.trim())){ $("ort").value=p; ortAuto=true; updateFn(); }
}
async function reverseGeocode(ll){
  try{ const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=14&addressdetails=1&lat=${ll.lat}&lon=${ll.lng}`);
    const j=await r.json(); applyAddress(j.address); }catch(e){}
}
async function search(){
  const q=$("q").value.trim(); if(!q) return;
  if(/^(strecke\s*)?\d{4}\s*(km|\/|\s\d)|^km\s*\d/i.test(q)){   // Bahn-km („6107 km 23,4“, „km 23,4“): kern/kmsuche.js erst jetzt laden
    try{ for(const d of ["lib/kmsuche.js","kern/kmsuche.js"]) await skriptLaden(d+"?v="+VERSION); }catch(e){ status("Bahn-km-Suche nicht verfügbar. Seite neu laden.","err",6000); return; }
    if(await kmSuchen(q)) return;
  }
  const nums=q.replace(/,/g," ").split(/\s+/).map(Number);
  if(nums.length===2&&nums.every(n=>!isNaN(n))){
    let lat,lng;
    if(Math.abs(nums[0])>1000) [lng,lat]=proj4("EPSG:"+$("epsg").value,"EPSG:4326",[nums[0],nums[1]]);
    else { lat=nums[0]; lng=nums[1]; }
    map.setView([lat,lng],17); reverseGeocode(L.latLng(lat,lng)); return;
  }
  try{
    status("Suche …","info");
    const r=await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&countrycodes=de&q="+encodeURIComponent(q));
    const j=await r.json();
    if(!j.length){ status("Nichts gefunden. Anders schreiben oder in der Karte zoomen.","warn",6000); return; }
    map.setView([+j[0].lat,+j[0].lon],17); applyAddress(j[0].address); status(""); if(isMob()) closeSheet(); else openStep(src?2:1);
  }catch(e){ status("Suche nicht erreichbar. Ort in der Karte anfahren.","err",6000); }
}
$("searchBtn").onclick=search;
$("q").addEventListener("keydown",e=>{ if(e.key==="Enter") search(); });
/* Die Suchzeile gehört allen Modi: Ein Modus holt sie mit sucheNach(ziel) in sein Seitenfeld,
   beim Moduswechsel kommt sie an ihren Platz in der Georeferenzierung zurück (kern/modi.js). */
const SUCHE={zeile:$("q").parentNode}; SUCHE.eltern=SUCHE.zeile.parentNode; SUCHE.vor=SUCHE.zeile.nextSibling;
function sucheNach(ziel){ ziel.appendChild(SUCHE.zeile); }
function sucheZurueck(){ SUCHE.eltern.insertBefore(SUCHE.zeile,SUCHE.vor); }
