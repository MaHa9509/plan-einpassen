"use strict";
/* Landesgrenzen, Bundesland automatisch, Prüfergebnis der Kartendienste, „alle Bundesländer“, Quellenangaben */
/* ---- Landesgrenzen (grenzen/laender.json, von der Action aus OSM erzeugt) ---- */
let GRENZEN=null;   // {BY:{bbox:[s,w,n,e], p:[ [ring(LatLng[]), ...], ... ], rb:[bbox je Ring]}}
function decodeRing(a){ const r=[]; let la=0,lo=0; for(let i=0;i<a.length;i+=2){ la+=a[i]; lo+=a[i+1]; r.push([la/1e5,lo/1e5]); } return r; }
function inRing(r,lat,lng){ let c=false; for(let i=0,j=r.length-1;i<r.length;j=i++){ const a=r[i],b=r[j];
  if((a[0]>lat)!==(b[0]>lat)&&lng<(b[1]-a[1])*(lat-a[0])/(b[0]-a[0])+a[1]) c=!c; } return c; }
function landAt(ll){
  if(!GRENZEN) return null;
  for(const k in GRENZEN){ const g=GRENZEN[k], b=g.bbox; if(ll.lat<b[0]||ll.lat>b[2]||ll.lng<b[1]||ll.lng>b[3]) continue;
    for(const poly of g.p){ let n=0; for(const r of poly) if(inRing(r,ll.lat,ll.lng)) n++; if(n%2) return k; } }
  return null;
}
async function ladeGrenzen(){
  try{ const r=await fetch("grenzen/laender.json",{cache:"no-cache"}); if(!r.ok) return;
    const j=await r.json(), G={};
    for(const k in j.laender){ if(!LAENDER[k]) continue; const e=j.laender[k];
      G[k]={bbox:e.bbox,p:e.p.map(poly=>poly.map(decodeRing))}; }
    if(Object.keys(G).length<10) return;    // unvollständig: lieber die festen Rahmen nehmen
    GRENZEN=G; landAuto(); if(alleLaender) rebuildLayers(true);
  }catch(e){}
}
/* Bundesland automatisch nach Planmitte (oder Kartenmitte), solange es nicht von Hand gewählt wurde */
let landManual=false;
function landAuto(){
  if(!GRENZEN||landManual||map.getZoom()<9) return;
  let ll=map.getCenter(); try{ if(src&&corners.length) ll=centroid(); }catch(e){}
  const k=landAt(ll); if(k&&k!==land) setLand(k);
}
map.on("moveend",()=>landAuto());
/* WMS-Ebene, deren Kacheln an den Landesgrenzen abgeschnitten werden */
const ClipWMS=L.TileLayer.WMS.extend({
  createTile(coords,done){
    const tile=document.createElement("canvas"), size=this.getTileSize(); tile.width=size.x; tile.height=size.y;
    const img=new Image(), karte=this._map, keys=this.options.clipKeys||[], o=coords.scaleBy(size), z=coords.z;
    tile._zeichne=(cv,bild)=>{ const ctx=cv.getContext("2d"); ctx.beginPath();   // auch für das Bild der Karte (kern/bild.js)
      keys.forEach(k=>{ const g=GRENZEN&&GRENZEN[k]; if(!g) return;
        g.p.forEach(poly=>poly.forEach(r=>{ r.forEach((q,i)=>{ const p=karte.project([q[0],q[1]],z).subtract(o); if(i) ctx.lineTo(p.x,p.y); else ctx.moveTo(p.x,p.y); }); ctx.closePath(); })); });
      ctx.clip("evenodd"); ctx.drawImage(bild,0,0,size.x,size.y); };
    img.onload=()=>{ if(!this._map){ done(null,tile); return; }   // Ebene inzwischen entfernt (z. B. Landwechsel)
      tile._zeichne(tile,img); done(null,tile); };
    img.onerror=e=>done(e,tile);
    img.src=tile._src=this.getTileUrl(coords);
    return tile;
  }
});
/* ---- Prüfergebnis der Kartendienste (dienste/status.json, von der Action „Kartendienste prüfen“) ---- */
let DIENSTSTATUS=null;
async function ladeDienststatus(){
  try{ const r=await fetch("dienste/status.json",{cache:"no-cache"}); if(!r.ok) return; const j=await r.json(); let neu=false;
    for(const k in j.laender||{}) for(const art of ["dop","alkis"]){ const st=j.laender[k][art], cfg=LAENDER[k]&&LAENDER[k][art]; if(!st||!cfg) continue;
      if(st.ok&&st.layers&&st.layers!==cfg.layers){ cfg.layers=st.layers; neu=true; }        // neuere Ebene automatisch verwenden
      if(st.ok&&st.format==="image/jpeg") cfg.nurJpeg=true;                                  // PNG geht bei diesem Dienst nicht
      if(st.ok) for(const f of ["url","version","styles","format"]) if(f in st&&st[f]!==cfg[f]){ cfg[f]=st[f]; neu=true; }   // funktionierende Variante oder Ersatzadresse aus der Prüfung
      if(!st.ok&&!cfg.gestoert){ cfg.gestoert=st.meldung||"gestört"; neu=true; } }
    DIENSTSTATUS=j; if(neu) rebuildLayers(true);
  }catch(e){}
}
/* Alle Länder: je Dienst (URL+Ebene) eine transparente WMS-Ebene, begrenzt auf die Rahmen der Länder, die ihn nutzen */
function makeAllLaender(kind){
  const by=new Map();
  for(const k in LAENDER){ const cfg=LAENDER[k][kind]; if(!cfg||cfg.gestoert||!LAENDER_BOX[k]) continue;
    const id=cfg.url+"|"+cfg.layers; if(!by.has(id)) by.set(id,{cfg,keys:[]}); by.get(id).keys.push(k); }
  const g=L.layerGroup(); g._alle=true; g._kind=kind;
  if(kind==="dop") g.addLayer(L.tileLayer(FIXED.esri.tpl,{maxZoom:22,maxNativeZoom:FIXED.esri.nz,attribution:FIXED.esri.attribution}));   // Lückenfüller
  by.forEach(({cfg,keys})=>{ const bounds=keys.map(boxOf).reduce((a,b)=>a.extend(b),L.latLngBounds(boxOf(keys[0]).getSouthWest(),boxOf(keys[0]).getNorthEast()));
    const opt={layers:cfg.layers,format:cfg.format==="image/jpeg"&&cfg.nurJpeg?"image/jpeg":"image/png",transparent:true,version:cfg.version||"1.1.1",styles:cfg.styles||"",
      maxZoom:22,maxNativeZoom:20,minZoom:kind==="dop"?10:14,bounds,clipKeys:keys};
    const l=GRENZEN&&keys.every(k=>GRENZEN[k])?new ClipWMS(cfg.url,opt):L.tileLayer.wms(cfg.url,opt); l._keys=keys; g.addLayer(l); });
  return g;
}
/* Quellenangaben nur für die Länder im Ausschnitt */
let amtAttr=[];
function updateAmtAttr(){
  const ac=map.attributionControl; amtAttr.forEach(a=>ac.removeAttribution(a)); amtAttr=[];
  if(!alleLaender) return;
  const z=map.getZoom(), dop=amtlich&&map.hasLayer(amtlich)&&z>=10, alk=alkisLayer&&map.hasLayer(alkisLayer)&&z>=14;   // erst ab der Zoomstufe, ab der die Länder-Ebene sichtbar ist
  if(!dop&&!alk) return; const v=map.getBounds();
  const qs=new Set(); for(const k in LAENDER_BOX){ const c=LAENDER[k]; if(!c||!v.intersects(boxOf(k))) continue;
    if((dop&&c.dop&&!c.dop.gestoert)||(alk&&c.alkis&&!c.alkis.gestoert)) qs.add(c.q); }
  qs.forEach(q=>{ ac.addAttribution(q); amtAttr.push(q); });
}
map.on("moveend",updateAmtAttr);
map.on("layeradd layerremove",e=>{ if(e.layer===amtlich||e.layer===alkisLayer) updateAmtAttr(); });
function makeAmtlich(watch){
  const c=LAENDER[land]; if(!c) return null;
  const l=wms(c.dop,c.q,false);
  if(watch){ let ok=0,err=0;
    l.on("tileload",()=>ok++);
    l.on("tileerror",()=>{ err++;
      if(err===6&&ok===0&&map.hasLayer(l)){
        setBase("esri",false);
        status(`Das amtliche Luftbild ${c.name} lädt gerade nicht. Auf das Esri-Luftbild umgeschaltet.`,"warn",9000);
      }});
  }
  return l;
}
function baseEntries(){ const e=[["amtlich",alleLaender?"Luftbild amtlich":land?"Luftbild "+land:"Luftbild amtlich",amtlich]];
  for(const k in FIXED) e.push([k,FIXED[k].name,fixedLayers[k]]); return e; }
function setBase(k,save){
  const sel=baseEntries().find(x=>x[0]===k); if(!sel||!sel[2]) return;
  baseEntries().forEach(([,,l])=>{ if(l&&map.hasLayer(l)) map.removeLayer(l); });
  sel[2].addTo(map); currentBase=k;
  if(sel[2].eachLayer){ const ls=[]; sel[2].eachLayer(l=>ls.push(l)); ls.reverse().forEach(l=>l.bringToBack&&l.bringToBack()); } else sel[2].bringToBack();
  if(save!==false){ basePref=k; try{ localStorage.setItem("pe_base",k); }catch(e){} }
  fillLayerUi();
}
function rebuildLayers(force){
  if(alleLaender&&amtlich&&amtlich._alle&&!force){ fillLayerUi(); return; }   // Ländermodus: Bundesland egal
  const alkisWasOn=alkisLayer&&map.hasLayer(alkisLayer);
  if(amtlich&&map.hasLayer(amtlich)) map.removeLayer(amtlich);
  if(alkisLayer) map.removeLayer(alkisLayer);
  const c=LAENDER[land];
  if(alleLaender){ amtlich=makeAllLaender("dop"); alkisLayer=makeAllLaender("alkis"); }
  else { amtlich=makeAmtlich(true); alkisLayer=c&&c.alkis&&!c.alkis.gestoert?wms(c.alkis,c.q,true):null; }
  // Amtliches Luftbild bevorzugen, außer der Nutzer hat bewusst eine andere Grundkarte gewählt
  if(!grundErlaubt("amtlich")){ fillLayerUi(); return; }   // der Modus bietet kein amtliches Luftbild an
  if(amtlich&&(!basePref||basePref==="amtlich"||currentBase==="amtlich")) setBase("amtlich",false);
  else if(!baseEntries().some(([,,l])=>l&&map.hasLayer(l))) setBase("esri",false);
  if(alkisWasOn&&alkisLayer&&ebeneErlaubt("flurstuecke")) alkisLayer.addTo(map);
  fillLayerUi();
}
