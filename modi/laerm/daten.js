"use strict";
/* Lärmmessung: Stand im Datenformat v2 des alten Tools „Lageplan Baulärmmessung“, Autospeicher, Projektdatei (.json) */
const LM_KEY="ubue_laerm";
const LM_KEY_ALT="laermLageplan.v1";   // Autospeicher des alten Tools: gleiche Adresse maha9509.github.io, also derselbe Browser-Speicher
const LM_BASIS={bm:"basemap",bmg:"basemapgrau"};   // Schlüssel wie im alten Tool (dort auch „osm“, wird zu farbig) → Grundkarten von UBÜ Maps
const lmBasis=()=>LM_BASIS[LS.base]||"basemap";
const lmNeu=()=>({title:"Baustelle\nOrt",k:20,view:null,base:"bm",lines:"all",pts:[],seq:1,v:2});
const lmDist=(a,b)=>map.distance([a.lat,a.lng],[b.lat,b.lng]);
let LS=lmNeu();

function lmSpeichern(){ try{ localStorage.setItem(LM_KEY,JSON.stringify(LS)); }catch(e){} }
function lmUebernehmen(s){ const S=Object.assign(lmNeu(),s); S.v=s.v; LS=laermMigrieren(S,lmDist); }

/* Ausschnitt und Grundkarte aus einem geladenen Stand zeigen */
function lmAnsicht(){
  grundkarteFestlegen(lmBasis());
  if(LS.view) map.setView([LS.view[0],LS.view[1]],Math.round(LS.view[2]));
  else if(LS.pts.length) map.fitBounds(L.latLngBounds(LS.pts.map(p=>[p.lat,p.lng])),{padding:[60,60],maxZoom:18});
}

/* Beim ersten Öffnen: eigenen Stand laden, sonst einmalig den des alten Lärm-Tools übernehmen */
function lmStandLaden(){
  let s=null, alt=false;
  try{ s=JSON.parse(localStorage.getItem(LM_KEY)); if(!s){ s=JSON.parse(localStorage.getItem(LM_KEY_ALT)); alt=!!s; } }catch(e){}
  if(!s||!s.pts) return;
  lmUebernehmen(s);
  if(alt&&LS.pts.length){ lmSpeichern(); lmAnsicht(); status("Der letzte Stand aus dem alten Lärm-Tool wurde übernommen.","ok",7000); }
}

function lmDateiname(){ return (LS.title.split("\n")[0]||"Messung").replace(/[^\wäöüÄÖÜß-]+/g,"_"); }
function lmProjektSpeichern(){
  const c=map.getCenter(), j={...LS,view:[c.lat,c.lng,map.getZoom()]};
  download(new Blob([JSON.stringify(j,null,1)],{type:"application/json"}),lmDateiname()+".json");
}
/* Projektdatei des alten Tools oder von hier öffnen */
function lmProjektOeffnen(j){
  if(!j||!Array.isArray(j.pts)) throw new Error("keine Lärm-Projektdatei");
  lmUebernehmen(j); lmAnsicht(); lmAlles(); status("Lageplan geöffnet.","ok",4000);
}
async function lmDateiLaden(f){
  try{ lmProjektOeffnen(JSON.parse(await f.text())); }
  catch(e){ console.error(e); status("Datei konnte nicht gelesen werden. Erwartet wird eine gespeicherte Lageplan-Datei (.json).","err",7000); }
}
