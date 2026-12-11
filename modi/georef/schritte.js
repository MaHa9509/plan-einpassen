"use strict";
/* Georeferenzierung: Schritte am PC (Akkordeon) und Handy-Leiste */
/* ======================= Schritte am PC (Akkordeon) ======================= */
const STEPS=[...document.querySelectorAll("#side .step")];
/* Geführt ist immer nur ein Schritt offen; im Expertenmodus (modi/georef/fuehrung.js) bleiben die anderen, wie sie sind */
function openStep(i){ const ex=document.body.classList.contains("experte");
  STEPS.forEach((s,j)=>{ if(j===i) s.classList.remove("zu"); else if(!ex) s.classList.add("zu"); }); updateSums(); }
STEPS.forEach((s,i)=>s.querySelector(".title").addEventListener("click",()=>{
  if(isMob()) return;
  if(s.classList.contains("zu")) openStep(i); else s.classList.add("zu");
}));
let fitDone=false, savedOnce=false;   // für die Häkchen bei Schritt 3 und 4
function updateSums(){ try{   // try: Variablen weiter unten sind beim Start evtl. noch nicht angelegt
  const done=[!!(land||$("ort").value.trim()), !!src, !!(src&&(fitDone||hist.length||pin)), gcps.length>=2, !!(src&&savedOnce)];
  STEPS.forEach((st,i)=>{ const nm=st.querySelector(".num"); st.classList.toggle("done",done[i]); nm.textContent=done[i]?"✓":nm.dataset.n; });
  const set=(n,t)=>{ const e=$("sum"+n); if(e){ e.textContent=t||""; e.title=t||""; } };
  set(1,$("ort").value.trim()||(LAENDER[land]?LAENDER[land].name:""));
  set(5,/_ort$/.test($("fnPreview").textContent)?"":$("fnPreview").textContent);
  set(2,src?src.name:"");
  set(3,src&&corners.length?$("rot").value+"°":"");
  set(4,gcps.length?gcps.length+" Punkt"+(gcps.length>1?"e":""):"");
}catch(e){}
  if(typeof fuehrungAktualisieren==="function") fuehrungAktualisieren();   // erst nach modi/georef/fuehrung.js vorhanden
}
openStep(0);
$("toOrt").onclick=e=>{ e.preventDefault(); openStep(0); setTimeout(()=>$("ort").focus(),30); };
["exportBtn","kmzBtn","projBtn"].forEach(id=>$(id).addEventListener("click",()=>{ if(src&&$("ort").value.trim()){ savedOnce=true; updateSums(); } }));

/* ======================= Handy-Leiste ======================= */
const isMob=()=>matchMedia("(max-width:820px)").matches;
const SHEETS={ort:{t:"Ort finden",s:[0]},plan:{t:"Plan laden",s:[1]},mehr:{t:"Einstellungen",s:[2,3]},speichern:{t:"Speichern",s:[4]}};
function openSheet(k){
  const side=$("side");
  if(side.dataset.open===k){ closeSheet(); return; }
  document.querySelectorAll("#side .step").forEach((s,i)=>s.classList.toggle("show",SHEETS[k].s.includes(i)));
  $("sheetTitle").textContent=SHEETS[k].t; side.classList.add("open"); side.dataset.open=k; side.scrollTop=0;
  document.querySelectorAll("#mobbar button").forEach(b=>b.classList.toggle("sel",b.dataset.a===k));
  if(k==="ort") setTimeout(()=>$("q").focus(),60);
}
function closeSheet(){ const side=$("side"); side.classList.remove("open"); side.dataset.open="";
  document.querySelectorAll(".mobbar button").forEach(b=>b.classList.remove("sel")); }
$("sheetClose").onclick=closeSheet;
function updateMobBar(){
  $("mbPin").classList.toggle("act",pinMode); $("mbPin").classList.toggle("sel",!!pin&&!pinMode);
  $("mbPunkte").classList.toggle("act",gcpMode);
  $("mbEye").classList.toggle("act",!planVisible);
  $("mbEye").lastChild.textContent=planVisible?"Plan aus":"Plan an"; $("mbEye").firstChild.innerHTML=sym(planVisible?"eye-off":"eye");
  $("eyeBtn").innerHTML=planVisible?sym("eye-off")+" Plan aus":sym("eye")+" Plan an"; $("eyeBtn").className=planVisible?"sec":"on";
}
$("eyeBtn").onclick=e=>{ e.currentTarget.blur(); if(!src) return status("Zuerst einen Plan laden.","warn",3000); planVisible=!planVisible; redraw(); };
document.querySelectorAll("#mobbar button").forEach(b=>b.onclick=()=>{
  const a=b.dataset.a;
  if(a==="plan"&&$("prjWahl").options.length<2){ closeSheet(); $("fileMob").click(); return; }   // ohne Projekte gleich die Dateiwahl, sonst das Blatt mit Projekten
  if(SHEETS[a]) return openSheet(a);
  closeSheet();
  if(a==="punkte") $("gcpBtn").click();
  else if(a==="eye"){ if(!src) return status("Zuerst einen Plan laden.","warn",3000); planVisible=!planVisible; redraw(); }
  else if(a==="pin") $("pinBtn").click();
  else if(a==="undo") undo();
  updateMobBar();
});
