"use strict";
/* Karten: Schutzgebiete der Länder (dienste/schutz_laender.js) als Kategorien der Gruppen in modi/karten/schutz.js.
   Je Land eine WMS-Ebene, an der Landesgrenze abgeschnitten (ClipWMS), ab Zoomstufe 8. Ebenennamen und gestörte Dienste
   kommen aus dem Prüfergebnis der Action (dienste/status.json, schutz.laender). Länder ohne eigenen oder mit gestörtem
   Dienst bekommen den bundesweiten Ersatz (SL.bund, Prüfergebnis schutz.laender._bund), ebenfalls an der Landesgrenze abgeschnitten. */
const SL=SCHUTZ_LAENDER;
SCHUTZ_DIENST.dienste.laender={url:null,z:4,opacity:.6,quelle:"Fachverwaltungen der Länder",attribution:"Schutzgebiete © Länder"};
Object.entries(SL.arten).forEach(([art,a])=>SCHUTZ_DIENST.kategorien.push({id:"l_"+art,gruppe:a.gruppe,dienst:"laender",art,name:a.name,recht:a.recht}));

/* Dienst mit Prüfergebnis; null, solange keine Ebene bekannt oder der Dienst gestört ist */
function schutzLaenderMit(c,st,quelle){
  if(!c||c.nur_bericht||(st&&!st.ok)) return null;   // nur_bericht: Ebene noch ungeklärt
  const layers=(st&&st.layers)||c.layers;
  return layers?{...c,layers,info:(st&&st.info)||"text/xml",version:c.version||"1.3.0",quelle:c.quelle||quelle}:null;
}
/* Dienst eines Landes für eine Art: eigener Dienst, sonst der Bundes-Ersatz (bund:true) */
function schutzLaenderCfg(k,art){
  const st=(((DIENSTSTATUS&&DIENSTSTATUS.schutz)||{}).laender||{}), eigen=SL.laender[k]&&SL.laender[k][art];
  return schutzLaenderMit(eigen,(st[k]||{})[art],SCHUTZ_DIENST.dienste.laender.quelle)
    ||(SL.laender[k]&&SL.bund&&schutzLaenderBund(art,st));
}
function schutzLaenderBund(art,st){ const c=schutzLaenderMit(SL.bund[art],(st._bund||{})[art]); return c&&{...c,bund:true}; }
/* Wie viele Länder eigene Dienste haben, wie viele den Bundes-Ersatz */
function schutzLaenderAbdeckung(art){
  const cs=Object.keys(SL.laender).map(k=>schutzLaenderCfg(k,art)).filter(Boolean), b=cs.filter(c=>c.bund).length;
  return {n:cs.length,text:`${cs.length-b} von 16 Ländern${b?`, ${b} weitere über ${SL.bund[art].quelle.split(",")[0]}`:""}, ab Zoomstufe 8`};
}

/* Ebenen der eingeschalteten Arten; neu gebaut nur, wenn sich die Auswahl ändert */
const schutzLaenderEbenen={};
function schutzLaenderZeigen(arten){
  for(const art in SL.arten){
    const an=arten.includes(art);
    if(!an&&schutzLaenderEbenen[art]){ map.removeLayer(schutzLaenderEbenen[art]); delete schutzLaenderEbenen[art]; }
    if(!an||schutzLaenderEbenen[art]) continue;
    const g=L.layerGroup(), d=SCHUTZ_DIENST.dienste.laender, by=new Map();   // gleicher Dienst (z. B. Bundes-Ersatz) → eine Ebene
    for(const k in SL.laender){ const c=schutzLaenderCfg(k,art); if(!c||!LAENDER_BOX[k]) continue;
      const id=c.url+"|"+c.layers; if(!by.has(id)) by.set(id,{c,keys:[]}); by.get(id).keys.push(k); }
    by.forEach(({c,keys})=>{ const opt={layers:c.layers,format:"image/png",transparent:true,version:c.version,pane:"schutz",zIndex:d.z,opacity:d.opacity,
        maxZoom:22,minZoom:8,bounds:keys.map(boxOf).reduce((a,b)=>a.extend(b),L.latLngBounds([])),clipKeys:keys,attribution:c.bund?"Schutzgebiete © "+c.quelle.split(",")[0]:d.attribution};
      if(c.crs==="EPSG:4326") opt.crs=L.CRS.EPSG4326;   // Dienst ohne Web Mercator
      g.addLayer(GRENZEN&&keys.every(k=>GRENZEN[k])?new ClipWMS(c.url,opt):L.tileLayer.wms(c.url,opt)); });
    schutzLaenderEbenen[art]=g.addTo(map);
  }
}

/* Legende des Landes in der Kartenmitte (erste Ebene); das Seitenfeld wird neu gezeichnet, wenn sich das Land ändert */
function schutzLaenderLegende(art){
  const ll=map.getCenter(), k=landAt(ll)||Object.keys(LAENDER_BOX).find(x=>boxOf(x).contains(ll)), c=k&&schutzLaenderCfg(k,art);
  if(!c) return null;
  const u=c.url+(c.url.includes("?")?"&":"?")+`SERVICE=WMS&REQUEST=GetLegendGraphic&VERSION=${c.version}&FORMAT=image/png&SLD_VERSION=1.1.0&LAYER=${encodeURIComponent(c.layers.split(",")[0])}`;
  return {url:u,land:(LAENDER[k]?LAENDER[k].name:k)+(c.bund?" ("+c.quelle.split(",")[0]+")":"")};
}
/* Link zur amtlichen Denkmalliste des Landes in der Kartenmitte (SL.denkmallisten), sonst nichts */
function schutzDenkmalliste(){
  const k=landAt(map.getCenter()), u=k&&(SL.denkmallisten||{})[k];
  return u?`<div class="hint">Denkmalliste ${esc(LAENDER[k]?LAENDER[k].name:k)}: <a href="${esc(u)}" target="_blank" rel="noopener">öffnen</a></div>`:"";
}
let schutzLand=null;
map.on("moveend",()=>{ if(modusAktiv!=="karten") return; const k=landAt(map.getCenter()); if(k&&k!==schutzLand){ schutzLand=k; schutzListe(); } });

/* Klick: Dienst des Landes, in dem der Punkt liegt */
function schutzLaenderZiel(art,ll){
  const k=landAt(ll)||Object.keys(LAENDER_BOX).find(x=>boxOf(x).contains(ll));
  return k?schutzLaenderCfg(k,art):null;
}
