"use strict";
/* Bahnkilometer-Ebene (Kacheln aus bahnkm/, erzeugt von der Action) */
/* Bahnkilometer: Kilometersteine (railway=milestone) aus OpenStreetMap.
   1. Wahl: vorbereitete Kacheln unter bahnkm/ (erzeugt monatlich von der GitHub Action „Bahnkilometer aktualisieren“).
   2. Wahl (Notlösung, z. B. bei lokal geöffneter Datei): Overpass-API, schonend mit automatischem Neuversuch. */
map.createPane("railkm").style.zIndex=640; map.getPane("railkm").style.pointerEvents="none";
const KM={servers:["https://overpass-api.de/api/interpreter","https://overpass.private.coffee/api/interpreter","https://maps.mail.ru/osm/tools/overpass/api/interpreter"],
  layer:L.layerGroup().addTo(map),seen:new Map(),cells:new Map(),idx:undefined,timer:null,done:[],busy:false,again:false,fails:0,waitUntil:0,
  attr:'Bahnkilometer: Daten © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> (ODbL)'};
const KM_HINT="Volle Kilometer gelb, ab Zoomstufe 16 auch die Hektometer.";
function kmParse(t){ const raw=t["railway:position:exact"]||t["railway:position"]; if(!raw) return null;
  const m=String(raw).replace(/^[a-z]+:/i,"").replace(",",".").match(/-?\d+(\.\d+)?/); return m?parseFloat(m[0]):null; }
function kmText(v){ return "km "+v.toLocaleString("de-DE",{minimumFractionDigits:1,maximumFractionDigits:3}); }
function kmDraw(){
  KM.layer.clearLayers(); if(!$("kmChk").checked||map.getZoom()<13) return;
  const b=map.getBounds().pad(.1), all=map.getZoom()>=16;
  KM.seen.forEach(k=>{ if(!b.contains(k.ll)) return; const full=Math.abs(k.v-Math.round(k.v))<.001; if(!all&&!full) return;
    KM.layer.addLayer(L.marker(k.ll,{pane:"railkm",interactive:false,keyboard:false,
      icon:L.divIcon({className:"kmlab"+(full?" full":""),html:kmText(k.v)+(k.line?" <span style='font-weight:400;color:var(--text-hinweis)'>"+k.line+"</span>":""),iconSize:null,iconAnchor:[-6,8]})})); });
}
async function kmIndex(){   // index.json der vorbereiteten Kacheln, einmal je Sitzung
  if(KM.idx!==undefined) return KM.idx;
  try{ const r=await fetch("bahnkm/index.json",{cache:"no-cache"}); if(!r.ok) throw 0;
    const j=await r.json(); KM.idx={stand:j.stand,g:j.groesse||.2,set:new Set(j.kacheln||[])}; }
  catch(e){ KM.idx=null; }
  return KM.idx;
}
async function kmLoad(manual){
  if(!$("kmChk").checked) return;
  if(map.getZoom()<13){ kmDraw(); $("kmInfo").textContent="Zum Anzeigen weiter hineinzoomen (ab Zoomstufe 13)."; if(manual) status("Bahnkilometer: weiter hineinzoomen (ab Zoomstufe 13), dann erscheinen sie.","info",5000); return; }
  const idx=await kmIndex();
  if(idx) return kmFromTiles(idx,manual);
  return kmFromOverpass(manual);
}
async function kmFromTiles(idx,manual){
  const f=Math.round(1/idx.g), b=map.getBounds().pad(.1), keys=[];
  for(let r=Math.floor(b.getSouth()*f);r<=Math.floor(b.getNorth()*f);r++)
    for(let c=Math.floor(b.getWest()*f);c<=Math.floor(b.getEast()*f);c++){ const k=r+"_"+c; if(idx.set.has(k)) keys.push(k); }
  const neu=keys.filter(k=>!KM.cells.has(k));
  if(neu.length) $("kmInfo").textContent="Lade Kilometersteine …";
  neu.forEach(k=>KM.cells.set(k,fetch("bahnkm/"+k+".json").then(r=>{ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
    .then(a=>a.forEach((p,i)=>KM.seen.set(k+"/"+i,{ll:L.latLng(p[0],p[1]),v:p[2],line:p[3]||""})))
    .catch(e=>{ KM.cells.delete(k); throw e; })));
  try{ await Promise.all(keys.map(k=>KM.cells.get(k))); }
  catch(e){ const t="Bahnkilometer konnten nicht geladen werden ("+(e.message||e)+")."; $("kmInfo").textContent=t; status(t,"err",8000); return; }
  const st=idx.stand?new Date(idx.stand+"T12:00").toLocaleDateString("de-DE"):"?";
  $("kmInfo").textContent=keys.length?`OpenStreetMap-Stand ${st}. ${KM_HINT}`:`Hier sind in OpenStreetMap keine Kilometersteine erfasst (Stand ${st}).`;
  if(!keys.length&&manual) status("Bahnkilometer: In diesem Ausschnitt sind in OpenStreetMap keine Kilometersteine erfasst.","info",6000);
  kmDraw();
}
async function kmFromOverpass(manual){
  if(KM.done.some(d=>d.contains(map.getBounds()))) return kmDraw();
  if(KM.busy){ KM.again=true; return; }                       // nie mehrere Abfragen gleichzeitig
  const wait=KM.waitUntil-Date.now();
  if(wait>0){ clearTimeout(KM.timer); KM.timer=setTimeout(kmLoad,wait); return; }
  const b=map.getBounds().pad(.5);                              // großzügig laden, damit Verschieben keine neue Abfrage braucht
  const q=`[out:json][timeout:25];node["railway"="milestone"](${b.getSouth()},${b.getWest()},${b.getNorth()},${b.getEast()});out body;`;
  KM.busy=true; $("kmInfo").textContent="Lade Kilometersteine (Overpass) …";
  try{
    let j=null, last="";
    for(const srv of KM.servers){
      try{ const r=await fetch(srv+"?data="+encodeURIComponent(q));
        if(!r.ok){ last=srv.split("/")[2]+": HTTP "+r.status; continue; }
        j=await r.json(); break;
      }catch(e){ last=srv.split("/")[2]+": "+(e.message||e); }
    }
    if(!j){
      KM.fails++; const s=Math.min(120,15*2**(KM.fails-1)); KM.waitUntil=Date.now()+s*1000;
      const t=`Overpass-Server ausgelastet (${last}). Neuer Versuch automatisch in ${s} s.`;
      $("kmInfo").textContent=t; status("Bahnkilometer: "+t,"info",6000);
      clearTimeout(KM.timer); KM.timer=setTimeout(kmLoad,s*1000); return;
    }
    KM.fails=0; let n=0;
    (j.elements||[]).forEach(e=>{ const v=kmParse(e.tags||{}); if(v==null) return; n++;
      KM.seen.set(e.id,{ll:L.latLng(e.lat,e.lon),v,line:(e.tags["railway:track_ref"]||e.tags.ref||"").slice(0,12)}); });
    KM.done.push(b); if(KM.done.length>30) KM.done.shift();
    $("kmInfo").textContent=n?`${n} Kilometersteine geladen (Overpass). ${KM_HINT}`:"Hier sind in OpenStreetMap keine Kilometersteine erfasst.";
    if(!n&&manual) status("Bahnkilometer: In diesem Ausschnitt sind in OpenStreetMap keine Kilometersteine erfasst.","info",6000);
    kmDraw();
  }finally{ KM.busy=false; if(KM.again){ KM.again=false; setTimeout(kmLoad,1500); } }
}
function setKm(){
  const on=$("kmChk").checked;
  if(on) map.attributionControl.addAttribution(KM.attr); else { map.attributionControl.removeAttribution(KM.attr); KM.layer.clearLayers(); }
  try{ localStorage.setItem("pe_railkm",on?"1":""); }catch(e){}
  if(on) kmLoad(true);
}
$("kmChk").onchange=e=>{ setKm(); e.target.blur(); };
map.on("moveend zoomend",()=>{ if(!$("kmChk").checked||!ebeneErlaubt("km")) return; kmDraw(); clearTimeout(KM.timer); KM.timer=setTimeout(kmLoad,600); });
try{ if(localStorage.getItem("pe_railkm")){ $("kmChk").checked=true; setKm(); } }catch(e){}
