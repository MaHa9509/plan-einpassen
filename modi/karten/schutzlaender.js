"use strict";
/* Karten: Schutzgebiete der Länder (dienste/schutz_laender.js) als Kategorien der Gruppen in modi/karten/schutz.js.
   Je Land eine WMS-Ebene, an der Landesgrenze abgeschnitten (ClipWMS), ab Zoomstufe 8. Ebenennamen und gestörte Dienste
   kommen aus dem Prüfergebnis der Action (dienste/status.json, schutz.laender). */
const SL=SCHUTZ_LAENDER;
SCHUTZ_DIENST.dienste.laender={url:null,z:4,opacity:.6,quelle:"Fachverwaltungen der Länder",attribution:"Schutzgebiete © Länder"};
Object.entries(SL.arten).forEach(([art,a])=>SCHUTZ_DIENST.kategorien.push({id:"l_"+art,gruppe:a.gruppe,dienst:"laender",art,name:a.name,recht:a.recht}));

/* Dienst eines Landes für eine Art mit dem Prüfergebnis; null, solange keine Ebene bekannt oder der Dienst gestört ist */
function schutzLaenderCfg(k,art){
  const c=SL.laender[k]&&SL.laender[k][art]; if(!c) return null;
  const st=((((DIENSTSTATUS&&DIENSTSTATUS.schutz)||{}).laender||{})[k]||{})[art];
  if(st&&!st.ok) return null;
  const layers=(st&&st.layers)||c.layers;
  return layers?{...c,layers,info:(st&&st.info)||"text/xml",version:c.version||"1.3.0"}:null;
}
const schutzLaenderAbdeckung=art=>Object.keys(SL.laender).filter(k=>schutzLaenderCfg(k,art)).length;

/* Ebenen der eingeschalteten Arten; neu gebaut nur, wenn sich die Auswahl ändert */
const schutzLaenderEbenen={};
function schutzLaenderZeigen(arten){
  for(const art in SL.arten){
    const an=arten.includes(art);
    if(!an&&schutzLaenderEbenen[art]){ map.removeLayer(schutzLaenderEbenen[art]); delete schutzLaenderEbenen[art]; }
    if(!an||schutzLaenderEbenen[art]) continue;
    const g=L.layerGroup(), d=SCHUTZ_DIENST.dienste.laender;
    for(const k in SL.laender){ const c=schutzLaenderCfg(k,art); if(!c||!LAENDER_BOX[k]) continue;
      const opt={layers:c.layers,format:"image/png",transparent:true,version:c.version,pane:"schutz",zIndex:d.z,opacity:d.opacity,
        maxZoom:22,minZoom:8,bounds:boxOf(k),clipKeys:[k],attribution:d.attribution};
      g.addLayer(GRENZEN&&GRENZEN[k]?new ClipWMS(c.url,opt):L.tileLayer.wms(c.url,opt)); }
    schutzLaenderEbenen[art]=g.addTo(map);
  }
}

/* Klick: Dienst des Landes, in dem der Punkt liegt */
function schutzLaenderZiel(art,ll){
  const k=landAt(ll)||Object.keys(LAENDER_BOX).find(x=>boxOf(x).contains(ll));
  return k?schutzLaenderCfg(k,art):null;
}
