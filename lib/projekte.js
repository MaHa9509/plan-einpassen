"use strict";
/* Projekte (Bauvorhaben) mit mehreren georeferenzierten Plänen: Namen, Projektdatei bauen und lesen.
   Reine Funktionen, Tests: tests/projekte.test.js. Gespeichert wird im Browser (modi/georef/projekte.js). */

/* Name, der im Projekt noch frei ist: „Lageplan“, „Lageplan (2)“, … */
function projektName(name,vorhanden){
  const basis=String(name||"").trim()||"Plan", frei=new Set((vorhanden||[]).map(n=>String(n).toLowerCase()));
  if(!frei.has(basis.toLowerCase())) return basis;
  for(let i=2;;i++){ const n=`${basis} (${i})`; if(!frei.has(n.toLowerCase())) return n; }
}

/* Pläne für die Liste: zuletzt gespeicherte zuerst */
function planeSortiert(plaene){ return [...plaene].sort((a,b)=>String(b.gespeichert||"").localeCompare(String(a.gespeichert||""))); }

/* Projektdatei: ein Projekt mit allen Plänen. Bilder als data:-Adresse (bild: Plan wie geladen, karte.bild: entzerrt für die Karte) */
function projektDatei(projekt,plaene){
  return {app:"ubue-projekt",v:1,name:projekt.name,erstellt:projekt.erstellt,
    plaene:plaene.map(p=>({name:p.name,gespeichert:p.gespeichert,state:p.state,bild:p.bild,karte:p.karte}))};
}

/* Projektdatei lesen und prüfen. Wirft einen Fehler mit lesbarem Text, wenn sie nicht passt */
function projektDateiLesen(j){
  if(!j||j.app!=="ubue-projekt") throw new Error("keine Projektdatei");
  if(!Array.isArray(j.plaene)) throw new Error("Projektdatei ohne Pläne");
  const bild=s=>typeof s==="string"&&/^data:image\//.test(s);
  const grenze=b=>Array.isArray(b)&&b.length===2&&b.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite));
  const plaene=j.plaene.filter(p=>p&&p.state&&Array.isArray(p.state.corners)&&p.state.corners.length===4&&bild(p.bild)).map(p=>({
    name:String(p.name||p.state.name||"Plan"),gespeichert:String(p.gespeichert||""),state:p.state,bild:p.bild,
    karte:p.karte&&bild(p.karte.bild)&&grenze(p.karte.grenze)?{bild:p.karte.bild,grenze:p.karte.grenze}:null}));
  if(!plaene.length) throw new Error("Projektdatei ohne lesbare Pläne");
  return {name:String(j.name||"Projekt"),erstellt:String(j.erstellt||""),plaene};
}

/* Stand der Sicherung als Datei: Text für die Projektliste und ob er warnen soll (nie gesichert oder seitdem geändert).
   Zeiten als „JJJJ-MM-TTThh:mm“ (wie gespeichert) */
function sicherungsStand(projekt,plaene){
  if(!plaene||!plaene.length) return {text:"",warnen:false};
  const g=projekt&&projekt.gesichert, d=g?`${g.slice(8,10)}.${g.slice(5,7)}.${g.slice(2,4)}`:"";
  if(!g) return {text:"Noch nicht als Datei gesichert.",warnen:true};
  if(plaene.some(p=>String(p.gespeichert||"")>g)) return {text:`Zuletzt am ${d} als Datei gesichert, seitdem geändert.`,warnen:true};
  return {text:`Zuletzt am ${d} als Datei gesichert.`,warnen:false};
}

if(typeof module!=="undefined") module.exports={projektName,planeSortiert,projektDatei,projektDateiLesen,sicherungsStand};
