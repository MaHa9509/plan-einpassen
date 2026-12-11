"use strict";
/* Georeferenzierung: Projektdatei, Zwischenspeicher (IndexedDB), Dateiname */
/* ======================= Projekt ======================= */
async function loadProject(f){
  try{ const j=JSON.parse(await f.text());
    if(Array.isArray(j.pts)&&!j.app){ await modusWechseln("laerm"); MODI.laerm.laden(j); return; }   // Lageplan der Lärmmessung
    if(j.app==="ubue-projekt") return await prjImport(j);   // Projekt mit mehreren Plänen (modi/georef/projekte.js)
    await openProject(j); status("Projekt geöffnet.","ok",4000); }
  catch(e){ console.error(e); status("Projektdatei öffnen nicht möglich ("+e.message+").","err",6000); }
}
async function openProject(j){
  {
    if(j.app!=="plan-einpassen") throw new Error("kein Projekt");
    const im=new Image(); im.src=j.image; await im.decode();
    const c=document.createElement("canvas"); c.width=im.naturalWidth; c.height=im.naturalHeight; c.getContext("2d").drawImage(im,0,0);
    src={canvas:c,base:c,w:c.width,h:c.height,name:j.name||"plan",dpi:j.dpi||null};
    if(j.white){ $("whiteOn").checked=true; $("whiteThr").value=j.white; }
    await applyWhite(); resetState();
    if(j.land) setLand(j.land);
    if(j.epsg) $("epsg").value=String(j.epsg);
    if(j.ort){ $("ort").value=j.ort; ortAuto=false; }
    if(j.scale) $("scale").value=j.scale;
    $("dpi").value=j.dpi||"";
    $("gcpMethod").value=j.method||"auto"; updateMethodHint();
    corners=j.corners.map(a=>L.latLng(a[0],a[1])); gcps=j.gcps||[]; saveRect=j.saveRect||null; pin=j.pin||null; updatePinUi(); updateSaveInfo();
    buildHandles(); map.fitBounds(L.latLngBounds(corners),{padding:[40,40]}); fitDone=true; redraw(); renderGcpList(); updateFn(); if(!isMob()) openStep(2);
  }
}
function projectState(){ return {app:"plan-einpassen",v:1,name:src.name,ort:$("ort").value.trim(),land,epsg:+$("epsg").value,scale:$("scale").value,dpi:src.dpi,
    corners:corners.map(c=>[c.lat,c.lng]),gcps,method:$("gcpMethod").value,saveRect,pin,white:$("whiteOn").checked?+$("whiteThr").value:0}; }
function download(blob,name){ const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),20000); }

/* ======================= Zwischenspeicher (IndexedDB, bleibt nach Neuladen) ======================= */
const AS={db:null,timer:null,base:null,restoring:false};
function asDb(){ return AS.db||(AS.db=new Promise((res,rej)=>{ const r=indexedDB.open("plan-einpassen",1);
  r.onupgradeneeded=()=>r.result.createObjectStore("kv"); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); })); }
async function asPut(k,v){ const db=await asDb(); return new Promise((res,rej)=>{ const t=db.transaction("kv","readwrite"); t.objectStore("kv").put(v,k); t.oncomplete=res; t.onerror=()=>rej(t.error); }); }
async function asGet(k){ const db=await asDb(); return new Promise((res,rej)=>{ const r=db.transaction("kv").objectStore("kv").get(k); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); }
function scheduleAutosave(){ if(AS.off||AS.restoring||!src||!corners.length||typeof indexedDB==="undefined") return; clearTimeout(AS.timer); AS.timer=setTimeout(autosave,800); }
async function autosave(){
  try{
    if(AS.base!==src.base){ const b=src.base, blob=await new Promise(r=>b.toBlob(r,"image/png")); await asPut("image",blob); AS.base=b; }
    await asPut("state",projectState());
  }catch(e){ console.warn("Zwischenspeichern fehlgeschlagen",e);
    if(!AS.gemeldet){ AS.gemeldet=true; status("Zwischenspeichern im Browser nicht möglich (Speicher voll oder privates Fenster). Plan im Projekt ablegen und als Datei sichern.","warn",10000); } }
}
async function restoreAutosave(){
  if(typeof indexedDB==="undefined") return;
  let url=null;
  try{
    const [j,blob]=await Promise.all([asGet("state"),asGet("image")]);
    if(!j||!blob||src) return;
    AS.restoring=true; url=URL.createObjectURL(blob);
    await openProject({...j,image:url}); AS.base=src.base;
    status("Letzter Stand wiederhergestellt.","ok",5000);
  }catch(e){ console.warn("Wiederherstellen fehlgeschlagen",e); status("Letzten Stand wiederherstellen nicht möglich. Plan neu laden.","warn",8000); }
  finally{ AS.restoring=false; if(url) URL.revokeObjectURL(url); }
}
$("ort").addEventListener("input",scheduleAutosave);
$("asClear").onclick=async e=>{ e.preventDefault(); if(!confirm("Zwischengespeicherten Plan löschen? Der Plan bleibt bis zum Neuladen sichtbar.")) return;
  try{ const db=await asDb(); db.transaction("kv","readwrite").objectStore("kv").clear(); AS.base=null; clearTimeout(AS.timer); AS.off=true; status("Zwischenspeicher gelöscht.","ok",4000); }
  catch(e){ console.error(e); status("Zwischenspeicher löschen nicht möglich ("+e.message+").","err",6000); } };
restoreAutosave();

/* ======================= Dateiname ======================= */
function datePart(){ const d=new Date(); return String(d.getFullYear()).slice(2)+String(d.getMonth()+1).padStart(2,"0")+String(d.getDate()).padStart(2,"0"); }
function cleanOrt(s){ return s.trim().replace(/\s+/g,"-").replace(/[^\p{L}\p{N}_-]/gu,"").replace(/-+/g,"-"); }
function updateFn(){ const o=cleanOrt($("ort").value); $("fnPreview").textContent=datePart()+"_"+(o||"ort"); updateSums(); }
function fileBase(){ const o=cleanOrt($("ort").value);
  if(!o){ status("Unter „Ort finden“ den Ort eintragen.","warn",6000);
    if(isMob()) openSheet("ort"); else openStep(0); setTimeout(()=>$("ort").focus(),60); return null; }
  return datePart()+"_"+o; }
updateFn();
