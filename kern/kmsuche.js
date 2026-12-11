"use strict";
/* Bahn-km-Suche in der Ortssuche (lädt erst bei Bedarf, aus kern/suche.js): „6107 km 23,4“ sucht bundesweit an der Strecke,
   „km 23,4“ im Kartenausschnitt. Daten: bahngleise/strecken.json (Strecke → Kacheln), Gleise und Kilometersteine aus den Kacheln.
   Rechnung in lib/kmsuche.js */
const KS={strecken:null,marken:L.layerGroup().addTo(map)};
async function ksStrecken(){
  if(!KS.strecken){ const r=await fetch("bahngleise/strecken.json"); if(!r.ok) throw new Error("Streckenverzeichnis fehlt"); KS.strecken=(await r.json()).s||{}; }
  return KS.strecken;
}
async function ksSteine(keys){   // Kilometersteine der Kacheln in KM.seen laden (wie kern/bahnkm.js), dann als Liste
  const idx=await kmIndex(); if(!idx) throw new Error("Kilometersteine nicht verfügbar");
  const da=keys.filter(k=>idx.set.has(k));
  da.filter(k=>!KM.cells.has(k)).forEach(k=>KM.cells.set(k,fetch("bahnkm/"+k+".json").then(r=>{ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
    .then(a=>a.forEach((p,i)=>KM.seen.set(k+"/"+i,{ll:L.latLng(p[0],p[1]),v:p[2],line:p[3]||""}))).catch(e=>{ KM.cells.delete(k); throw e; })));
  await Promise.all(da.map(k=>KM.cells.get(k)));
  const f=Math.round(1/idx.g), drin=new Set(da);
  return [...KM.seen.values()].filter(s=>drin.has(Math.floor(s.ll.lat*f)+"_"+Math.floor(s.ll.lng*f))).map(s=>({lat:s.ll.lat,lng:s.ll.lng,v:s.v}));
}
async function kmSuchen(q){
  const e=kmEingabe(q); if(!e) return false;
  status("Bahn-km wird gesucht …","info");
  try{
    let steine;
    if(e.strecke){
      const keys=(await ksStrecken())[e.strecke];
      if(!keys){ status(`Strecke ${e.strecke} ist in OpenStreetMap nicht erfasst.`,"warn",6000); return true; }
      const linien=(await Promise.all(keys.map(k=>giCell(k).catch(()=>[])))).flat()
        .filter(w=>String(w.tags.ref||"").split(";").map(x=>x.trim()).includes(e.strecke)).map(w=>w.pts);
      steine=(await ksSteine(keys)).filter(s=>linien.some(l=>kmAbstandLinie(s,l)<40));
    } else {
      const b=map.getBounds(), idx=await kmIndex(), f=idx?Math.round(1/idx.g):5, keys=[];
      if(map.getZoom()<11){ status("Für „km …“ ohne Streckennummer erst an die Strecke zoomen oder die Streckennummer davor schreiben (z. B. 6107 km 23,4).","info",7000); return true; }
      for(let r=Math.floor(b.getSouth()*f);r<=Math.floor(b.getNorth()*f);r++) for(let c=Math.floor(b.getWest()*f);c<=Math.floor(b.getEast()*f);c++) keys.push(r+"_"+c);
      steine=(await ksSteine(keys)).filter(s=>b.contains([s.lat,s.lng]));
    }
    const orte=kmOrte(steine,e.km);
    if(!orte.length){ status(`km ${fmtNum(e.km,3)} ${e.strecke?"an Strecke "+e.strecke:"im Kartenausschnitt"} nicht gefunden (keine passenden Kilometersteine in OpenStreetMap).`,"warn",7000); return true; }
    ksZeigen(e,orte); status(orte.length>1?`${orte.length} Stellen gefunden (z. B. Kilometersprung oder mehrere Strecken), alle markiert.`:"",orte.length>1?"info":"",6000);
  }catch(x){ status("Bahn-km-Suche nicht möglich ("+(x.message||x)+").","err",7000); }
  return true;
}
function ksZeigen(e,orte){
  KS.marken.clearLayers();
  const text=o=>{ const k=landAt(L.latLng(o.lat,o.lng)), ep=k&&LAENDER[k]?String(LAENDER[k].epsg):$("epsg").value, u=proj4("EPSG:4326","EPSG:"+ep,[o.lng,o.lat]);   // UTM-Zone des Landes an der Stelle
    return `${e.strecke?"Strecke "+e.strecke+", ":""}Bahn-km ≈ ${fmtNum(e.km,3)}; E ${fmtNum(u[0],1)} · N ${fmtNum(u[1],1)} (EPSG:${ep})`; };
  const pops=orte.map(o=>{
    const html=`<div class="gih">${e.strecke?"Strecke "+e.strecke+" · ":""}km ${fmtNum(e.km,3)}</div>
      <div>${o.a===o.b?"Kilometerstein":"interpoliert aus km "+fmtNum(o.a,1)+" und "+fmtNum(o.b,1)}</div><div>${text(o).split("; ")[1]}</div>
      <button class="sec" data-kopieren>Angaben kopieren</button><div class="gif">Quelle: OpenStreetMap (Kilometersteine), keine amtliche DB-Angabe.</div>`;
    const m=L.circleMarker([o.lat,o.lng],{radius:8,color:farbe("marke-gleis"),weight:3,fillOpacity:.3}).addTo(KS.marken)
      .bindPopup(html,{className:"gipop",maxWidth:isMob()?270:320});
    m.on("popupopen",ev=>{ ev.popup.getElement().querySelector("[data-kopieren]").onclick=async()=>{
      try{ await navigator.clipboard.writeText(text(o)); status("Angaben kopiert.","ok",3000); }catch(x){ status("Kopieren nicht möglich. Text markieren und mit Strg+C kopieren.","err",3000); } }; });
    return m;
  });
  if(orte.length===1) map.setView([orte[0].lat,orte[0].lng],16);
  else map.fitBounds(L.latLngBounds(orte.map(o=>[o.lat,o.lng])).pad(.2),{maxZoom:16});
  pops[0].openPopup();
  if(isMob()&&typeof closeSheet==="function") closeSheet();
}
