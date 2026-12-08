"use strict";
/* Lärmmessung: Stand (Datenformat v2), Autospeicher im Browser, Projektdatei (.json) */
const LM_KEY="ubue_laerm";
const LM_BASIS={bm:"basemap",bmg:"basemapgrau"};   // gespeicherte Schlüssel → Grundkarten von UBÜ Maps
const lmBasis=()=>LM_BASIS[LS.base]||"basemap";
const lmKarten=()=>({grund:[lmBasis()],ebenen:[],knopf:false});   // nur basemap.de, keine Ebenen, kein Knopf „🗂 Karte“
const lmNeu=()=>({title:"Baustelle\nOrt",k:20,view:null,base:"bm",lines:"all",pts:[],seq:1,v:2});
const lmDist=(a,b)=>map.distance([a.lat,a.lng],[b.lat,b.lng]);
let LS=lmNeu();

function lmSpeichern(){ try{ localStorage.setItem(LM_KEY,JSON.stringify(LS)); }catch(e){} }
function lmUebernehmen(s){ LS=Object.assign(lmNeu(),s); }

/* Ausschnitt und Grundkarte aus einem geladenen Stand zeigen */
function lmAnsicht(){
  kartenWaehlen(lmKarten());
  if(LS.view) map.setView([LS.view[0],LS.view[1]],Math.round(LS.view[2]));
  else if(LS.pts.length) map.fitBounds(L.latLngBounds(LS.pts.map(p=>[p.lat,p.lng])),{padding:[60,60],maxZoom:18});
}

/* Gespeicherten Stand aus dem Browser laden */
try{ const s=JSON.parse(localStorage.getItem(LM_KEY)); if(s&&Array.isArray(s.pts)) lmUebernehmen(s); }catch(e){}

function lmDateiname(){ return (LS.title.split("\n")[0]||"Messung").replace(/[^\wäöüÄÖÜß-]+/g,"_"); }
function lmProjektSpeichern(){
  const c=map.getCenter(), j={...LS,view:[c.lat,c.lng,map.getZoom()]};
  download(new Blob([JSON.stringify(j,null,1)],{type:"application/json"}),lmDateiname()+".json");
}
/* Projektdatei öffnen */
function lmProjektOeffnen(j){
  if(!j||!Array.isArray(j.pts)) throw new Error("keine Lärm-Projektdatei");
  lmUebernehmen(j); lmAnsicht(); lmAlles(); status("Lageplan geöffnet.","ok",4000);
}
async function lmDateiLaden(f){
  try{ lmProjektOeffnen(JSON.parse(await f.text())); }
  catch(e){ console.error(e); status("Datei konnte nicht gelesen werden. Erwartet wird eine gespeicherte Lageplan-Datei (.json).","err",7000); }
}
