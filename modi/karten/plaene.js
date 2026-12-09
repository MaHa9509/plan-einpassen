"use strict";
/* Modus Karten: Pläne des gewählten Projekts einzeln zuschalten (Feld „Karte“, Abschnitt „Eigene Pläne“).
   Jeder Plan liegt als entzerrtes Bild unter den Schutzgebieten (eigene Ebene „plaene“, 420 < Schutzgebiete 430).
   Ob ein Plan an ist, steht in seinem Eintrag (inKarte); zu Beginn aus. Projekte und Speicher: modi/georef/projekte.js */
map.createPane("plaene").style.zIndex=420; map.getPane("plaene").style.pointerEvents="none";
const pkEbenen=new Map();   // Plan-Id → {ebene, url}
let pkAn=false;

function pkWeg(id){ const e=pkEbenen.get(id); if(e){ map.removeLayer(e.ebene); URL.revokeObjectURL(e.url); pkEbenen.delete(id); } }
async function pkZeigen(){
  if(!pkAn) return;
  const pl=planeSortiert(await prjPlaene(PRJ.aktiv));
  $("pkListe").innerHTML=pl.map(p=>`<label class="chk"><input type="checkbox" data-plan="${p.id}"${p.inKarte?" checked":""}${p.karte?"":" disabled"}>
    <span>${esc(p.name)}${p.karte?`<a href="#" class="pkZeig" data-zeig="${p.id}">zeigen</a>`:""}<br><span class="hint">${prjZeit(p.gespeichert)}</span></span></label>`).join("")||
    `<div class="hint">${PRJ.aktiv?"Noch kein Plan im Projekt.":"Kein Projekt gewählt."} Pläne legt die Georeferenzierung unter „Speichern“ im Projekt ab.</div>`;
  const an=new Set(pl.filter(p=>p.inKarte&&p.karte).map(p=>p.id));
  for(const id of [...pkEbenen.keys()]) if(!an.has(id)) pkWeg(id);
  for(const p of pl) if(an.has(p.id)&&!pkEbenen.has(p.id)){
    const url=URL.createObjectURL(p.karte.bild);
    pkEbenen.set(p.id,{url,ebene:L.imageOverlay(url,p.karte.grenze,{pane:"plaene",opacity:.7,interactive:false}).addTo(map)}); }
}
function pkModus(an){ pkAn=an; if(an) pkZeigen(); else for(const id of [...pkEbenen.keys()]) pkWeg(id); }

document.addEventListener("projekt",()=>pkZeigen());
$("pkListe").addEventListener("click",async e=>{
  const z=e.target.closest("[data-zeig]"); if(!z) return;
  e.preventDefault(); e.stopPropagation();
  const p=await prjPlan(z.dataset.zeig); if(p&&p.karte){ map.fitBounds(p.karte.grenze,{padding:[40,40]}); if(isMob()) setLayerPanel(false); }
});
$("pkListe").addEventListener("change",async e=>{
  const c=e.target.closest("[data-plan]"); if(!c) return;
  const p=await prjPlan(c.dataset.plan); if(!p) return;
  p.inKarte=c.checked; await prjPlanPut(p); pkZeigen();
});
