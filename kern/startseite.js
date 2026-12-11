"use strict";
/* Startseite „Aufgabe wählen“: große Karten je Modus und „Weiterarbeiten“ mit dem zuletzt genutzten Modus.
   Erscheint beim Öffnen ohne Adresse (#…), außer „Beim nächsten Öffnen nicht mehr zeigen“ ist angekreuzt (gemerkt).
   Jederzeit wieder über das Menü ⋯ (kern/menue.js). Die Modi melden dafür aufgabe und beschreibung an (kern/modi.js). */
const START_AUS_KEY="ubue_start_aus";
const startEl=document.createElement("div"); startEl.id="startseite"; startEl.setAttribute("role","dialog"); startEl.setAttribute("aria-label","Startseite");
document.body.appendChild(startEl);
function startAus(){ try{ return localStorage.getItem(START_AUS_KEY)==="1"; }catch(e){ return false; } }

function startseiteZeigen(){
  let zuletzt=null; try{ zuletzt=localStorage.getItem("ubue_modus"); }catch(e){}
  const m=MODI[zuletzt], plan=zuletzt==="georef"&&typeof src!=="undefined"&&src?" · "+esc(src.name):"";
  startEl.innerHTML=`<div class="box"><h2>UBÜ Maps</h2><div class="hint">Aufgabe wählen.</div>
    ${m?`<button id="startWeiter">Weiterarbeiten: ${m.titel}${plan}</button>`:""}
    <div class="kacheln">${Object.entries(MODI).map(([id,x])=>`<button class="kachel" data-modus="${id}"><span>${sym(x.symbol)}</span>
      <b>${x.aufgabe||x.titel}</b><span class="hint">${x.beschreibung||""}</span></button>`).join("")}</div>
    <label class="chk"><input type="checkbox" id="startAus" ${startAus()?"checked":""}><span>Beim nächsten Öffnen nicht mehr zeigen<br>
      <span class="hint">Die Startseite bleibt ${isMob()?"über den Modus-Knopf oben in der Karte":"über das Menü ⋯ rechts neben dem Titel"} erreichbar.</span></span></label></div>`;
  startEl.querySelectorAll(".kachel").forEach(b=>b.onclick=()=>{ startseiteZu(); modusWechseln(b.dataset.modus); });
  if(m) $("startWeiter").onclick=()=>{ startseiteZu(); modusWechseln(zuletzt); };
  $("startAus").onchange=e=>merken(START_AUS_KEY,e.target.checked?"1":"");
  startEl.classList.add("offen");
  if(zuletzt==="georef"&&!plan) setTimeout(()=>{ if(startEl.classList.contains("offen")&&src) startseiteZeigen(); },1500);   // Plan wird noch aus dem Zwischenspeicher geholt
}
function startseiteZu(){ startEl.classList.remove("offen"); }
startEl.addEventListener("click",e=>{ if(e.target===startEl) startseiteZu(); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&startEl.classList.contains("offen")) startseiteZu(); });
menuePunkt({text:"Startseite",klick:startseiteZeigen});
