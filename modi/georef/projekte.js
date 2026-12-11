"use strict";
/* Georeferenzierung: Projekte (Bauvorhaben) mit mehreren Plänen, im Browser (IndexedDB „ubue-projekte“), dazu die Projektdatei.
   Rechenteil lib/projekte.js. Anzeige der Pläne im Modus Karten: modi/karten/plaene.js.
   Ein Plan wird mit Bild, Passpunkten (projectState) und einem entzerrten Kartenbild für den Modus Karten abgelegt. */
const PRJ={db:null,aktiv:localStorage.getItem("ubue_projekt")||""};
function prjDb(){ return PRJ.db||(PRJ.db=new Promise((res,rej)=>{ const r=indexedDB.open("ubue-projekte",1);
  r.onupgradeneeded=()=>{ const d=r.result; d.createObjectStore("projekte",{keyPath:"id"}); d.createObjectStore("plaene",{keyPath:"id"}).createIndex("projekt","projekt"); };
  r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); })); }
async function prjTx(store,mode,f){ const db=await prjDb(); return new Promise((res,rej)=>{
  const t=db.transaction(store,mode), r=f(t.objectStore(store)); let out; if(r) r.onsuccess=()=>{ out=r.result; };
  t.oncomplete=()=>res(out); t.onerror=()=>rej(t.error); }); }
const prjAlle=()=>prjTx("projekte","readonly",s=>s.getAll());
const prjPlaene=id=>id?prjTx("plaene","readonly",s=>s.index("projekt").getAll(id)):Promise.resolve([]);
const prjPlan=id=>prjTx("plaene","readonly",s=>s.get(id));
const prjPlanPut=p=>prjTx("plaene","readwrite",s=>s.put(p));
const prjId=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const prjJetzt=()=>new Date().toISOString().slice(0,16);
const prjZeit=t=>t?`${t.slice(8,10)}.${t.slice(5,7)}.${t.slice(2,4)}, ${t.slice(11,16)}`:"";

function prjWaehlen(id){ PRJ.aktiv=id||""; localStorage.setItem("ubue_projekt",PRJ.aktiv); prjZeigen(); document.dispatchEvent(new Event("projekt")); }
async function prjNeu(){
  const name=prompt("Name des Projekts (z. B. Bauvorhaben)",$("ort").value.trim()); if(!name||!name.trim()) return false;
  const p={id:prjId(),name:projektName(name.trim(),(await prjAlle()).map(x=>x.name)),erstellt:prjJetzt()};
  await prjTx("projekte","readwrite",s=>s.put(p)); prjWaehlen(p.id); return true;
}

/* Auswahl und Liste in Schritt 2 */
async function prjZeigen(){
  if(typeof indexedDB==="undefined") return;
  const alle=(await prjAlle()).sort((a,b)=>a.name.localeCompare(b.name,"de"));
  if(PRJ.aktiv&&!alle.some(p=>p.id===PRJ.aktiv)) PRJ.aktiv="";
  for(const s of document.querySelectorAll("select.prjWahl"))
    s.innerHTML=`<option value="">– kein Projekt –</option>`+alle.map(p=>`<option value="${p.id}"${p.id===PRJ.aktiv?" selected":""}>${esc(p.name)}</option>`).join("");
  const pl=planeSortiert(await prjPlaene(PRJ.aktiv));
  $("prjListe").innerHTML=pl.map(p=>`<div class="prjZeile"><a href="#" data-oeffnen="${p.id}">${esc(p.name)}</a><span class="hint">${prjZeit(p.gespeichert)}</span>
    <button class="sec fix" data-weg="${p.id}" aria-label="Plan ${esc(p.name)} löschen">✕</button></div>`).join("")||
    `<div class="hint">${PRJ.aktiv?"Noch kein Plan in diesem Projekt. Plan einpassen, dann unter „Speichern“ im Projekt ablegen.":"Pläne eines Bauvorhabens lassen sich in einem Projekt sammeln."}</div>`;
  $("prjMehr").style.display=PRJ.aktiv?"":"none";
  const st=sicherungsStand(alle.find(p=>p.id===PRJ.aktiv),pl), e=$("prjSicherung");
  e.textContent=st.text; e.classList.toggle("prjWarnen",st.warnen);
}

/* Dauerhaften Speicher anfordern: Chrome, Edge und Firefox löschen die Projekte dann auch bei Platzmangel nicht (Firefox fragt einmal nach).
   Die 7-Tage-Regel von Safari bleibt davon unberührt, deshalb der Hinweis auf die Sicherung als Datei. */
async function prjDauerhaft(){ try{ if(navigator.storage&&navigator.storage.persist&&!await navigator.storage.persisted()) await navigator.storage.persist(); }catch(e){} }

/* Entzerrtes Bild des aktuellen Plans für den Modus Karten (wie die Vorschau, mit Grenzen in Grad) */
async function prjKartenBild(){
  const f=planFwd(), inv=planInv(), O=outline({x:0,y:0,w:src.w,h:src.h},24).map(f);
  const xs=O.map(p=>p[0]), ys=O.map(p=>p[1]), x0=Math.min(...xs), y0=Math.min(...ys), x1=Math.max(...xs), y1=Math.max(...ys);
  const MAXP=TOUCH?1200:2000, px=Math.max(x1-x0,y1-y0)/MAXP, Wd=Math.max(1,Math.ceil((x1-x0)/px)), Ht=Math.max(1,Math.ceil((y1-y0)/px));
  const out=resample(Wd,Ht,(x,y)=>inv([x0+x*px,y0+y*px]),srcData(MAXP*1.5),{x:0,y:0,w:src.w,h:src.h});
  const bild=await new Promise(r=>toCanvas(Wd,Ht,out).toBlob(r,"image/png"));
  const b=L.latLngBounds(unW([x0,y0+Ht*px]),unW([x0+Wd*px,y0]));
  return {bild,grenze:[[b.getSouth(),b.getWest()],[b.getNorth(),b.getEast()]]};
}

/* Schritt „Speichern“: Plan im Projekt ablegen (ein geöffneter Plan wird aktualisiert) */
$("projBtn").onclick=async()=>{
  if(!src) return;
  try{
    if(!PRJ.aktiv&&!await prjNeu()) return;
    const pl=await prjPlaene(PRJ.aktiv), alt=src.planId&&pl.find(p=>p.id===src.planId);
    let name=alt?alt.name:prompt("Name des Plans",projektName(src.name.replace(/\.[^.]+$/,""),pl.map(p=>p.name)));
    if(!name||!name.trim()) return;
    if(!alt) name=projektName(name.trim(),pl.map(p=>p.name));
    status("Plan wird abgelegt …","info");
    const p={id:alt?alt.id:prjId(),projekt:PRJ.aktiv,name,gespeichert:prjJetzt(),state:projectState(),
      bild:await new Promise(r=>src.base.toBlob(r,"image/png")),karte:await prjKartenBild(),inKarte:alt?alt.inKarte:false};
    await prjPlanPut(p); src.planId=p.id; prjZeigen(); document.dispatchEvent(new Event("projekt")); prjDauerhaft();
    status(`Plan „${name}“ im Projekt ${alt?"aktualisiert":"abgelegt"}. Im Modus Karten unter „Karte“ zuschaltbar.`,"ok",6000);
  }catch(e){ console.error(e); status("Ablegen nicht möglich ("+e.message+").","err",6000); }
};

async function prjOeffnen(id){
  const p=await prjPlan(id); if(!p) return;
  const url=URL.createObjectURL(p.bild);
  try{ await openProject({...p.state,image:url}); src.planId=id; status(`Plan „${p.name}“ geöffnet.`,"ok",4000); }
  catch(e){ status("Plan öffnen nicht möglich.","err",5000); }
  finally{ URL.revokeObjectURL(url); }
}

/* Projektdatei: ganzes Projekt sichern bzw. übernehmen (Öffnen über „Plan laden“, siehe loadProject) */
async function prjExport(){
  const prj=(await prjAlle()).find(p=>p.id===PRJ.aktiv), pl=planeSortiert(await prjPlaene(PRJ.aktiv));
  if(!prj||!pl.length) return status("Im Projekt liegt noch kein Plan.","warn",4000);
  const daten=b=>new Promise(r=>{ const f=new FileReader(); f.onload=()=>r(f.result); f.readAsDataURL(b); });
  const plaene=await Promise.all(pl.map(async p=>({...p,bild:await daten(p.bild),karte:p.karte&&{bild:await daten(p.karte.bild),grenze:p.karte.grenze}})));
  download(new Blob([JSON.stringify(projektDatei(prj,plaene))],{type:"application/json"}),datePart()+"_"+(cleanOrt(prj.name)||"projekt")+"_projekt.json");
  prj.gesichert=prjJetzt(); await prjTx("projekte","readwrite",s=>s.put(prj)); prjZeigen();
  status(`Projekt „${prj.name}“ mit ${pl.length} ${pl.length===1?"Plan":"Plänen"} gesichert.`,"ok",5000);
}
async function prjImport(j){
  const d=projektDateiLesen(j), blob=u=>fetch(u).then(r=>r.blob());
  const prj={id:prjId(),name:projektName(d.name,(await prjAlle()).map(p=>p.name)),erstellt:d.erstellt||prjJetzt(),gesichert:prjJetzt()};   // kommt aus einer Datei, ist also gesichert
  await prjTx("projekte","readwrite",s=>s.put(prj));
  for(const p of d.plaene) await prjPlanPut({id:prjId(),projekt:prj.id,name:p.name,gespeichert:p.gespeichert,state:p.state,bild:await blob(p.bild),
    karte:p.karte&&{bild:await blob(p.karte.bild),grenze:p.karte.grenze},inKarte:false});
  prjWaehlen(prj.id); if(!isMob()) openStep(1);   // Liste der Pläne zeigen
  status(`Projekt „${prj.name}“ mit ${d.plaene.length} ${d.plaene.length===1?"Plan":"Plänen"} übernommen.`,"ok",6000);
}
async function prjLoeschen(){
  const prj=(await prjAlle()).find(p=>p.id===PRJ.aktiv); if(!prj) return;
  const pl=await prjPlaene(prj.id);
  if(!confirm(`Projekt „${prj.name}“ mit ${pl.length} ${pl.length===1?"Plan":"Plänen"} aus diesem Browser löschen?`)) return;
  for(const p of pl) await prjTx("plaene","readwrite",s=>s.delete(p.id));
  await prjTx("projekte","readwrite",s=>s.delete(prj.id)); prjWaehlen("");
}

document.addEventListener("change",e=>{ if(e.target.matches("select.prjWahl")) prjWaehlen(e.target.value); });
$("prjNeu").onclick=()=>prjNeu();
$("prjExport").onclick=e=>{ e.preventDefault(); prjExport(); };
$("prjLoeschen").onclick=e=>{ e.preventDefault(); prjLoeschen(); };
$("prjListe").onclick=async e=>{
  const a=e.target.closest("[data-oeffnen]"), w=e.target.closest("[data-weg]");
  if(a){ e.preventDefault(); prjOeffnen(a.dataset.oeffnen); }
  if(w){ const p=await prjPlan(w.dataset.weg); if(p&&confirm(`Plan „${p.name}“ aus dem Projekt löschen?`)){
    await prjTx("plaene","readwrite",s=>s.delete(p.id)); prjZeigen(); document.dispatchEvent(new Event("projekt")); } }
};
prjZeigen();
