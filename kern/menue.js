"use strict";
/* Menü ⋯ für Seltenes (Startseite, Expertenmodus): am PC Knopf rechts neben dem Titel, am Handy unten in der Liste des Modus-Knopfs (kern/modi.js).
   Ein Eintrag: menuePunkt({text, klick(), haken?:()=>bool (dann Schalter), sichtbar?:()=>bool}) */
const MENUE=[];
function menuePunkt(p){ MENUE.push(p); menueBauen(); }
function menueHtml(){
  return MENUE.map((p,i)=>!p.sichtbar||p.sichtbar()?(p.haken
    ?`<label class="chk menueZeile"><input type="checkbox" data-menue="${i}" ${p.haken()?"checked":""}><span>${p.text}</span></label>`
    :`<button class="menueZeile" data-menue="${i}">${p.text}</button>`):"").join("");
}
function menueAnbinden(el,schliessen){
  el.querySelectorAll("[data-menue]").forEach(b=>{ const p=MENUE[+b.dataset.menue];
    if(p.haken) b.onchange=()=>{ p.klick(b.checked); schliessen(); };
    else b.onclick=()=>{ schliessen(); p.klick(); }; });
}
/* PC: Knopf ⋯ im Titel mit aufklappender Liste */
const menueEl=document.createElement("div"); menueEl.id="menue";
menueEl.innerHTML=`<button id="menueKnopf" class="sec" title="Mehr" aria-label="Mehr" aria-expanded="false">${sym("ellipsis")}</button><div class="liste" role="menu"></div>`;
document.querySelector("#side h1").appendChild(menueEl);
const menueZu=()=>{ menueEl.classList.remove("offen"); $("menueKnopf").setAttribute("aria-expanded","false"); };
$("menueKnopf").onclick=e=>{ e.stopPropagation(); menueBauen(); const auf=menueEl.classList.toggle("offen"); $("menueKnopf").setAttribute("aria-expanded",String(auf)); };
document.addEventListener("click",e=>{ if(!menueEl.contains(e.target)) menueZu(); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape") menueZu(); });
function menueBauen(){
  const l=menueEl.querySelector(".liste"); l.innerHTML=menueHtml(); menueAnbinden(l,menueZu);
  menueEl.style.display=MENUE.length?"":"none";
  const k=$("modusKnopf"); if(k) menueHandy(k);
}
/* Handy: Einträge unter den Modi in der Liste des Modus-Knopfs, zuletzt die Version (steht am Handy sonst nirgends) */
function menueHandy(knopf){
  const l=knopf.querySelector(".liste"); if(!l) return;
  l.querySelectorAll(".menueZeile").forEach(e=>e.remove());
  l.insertAdjacentHTML("beforeend",menueHtml()+`<div class="menueZeile hint">${document.querySelector("#side h1 span").textContent}</div>`); menueAnbinden(l,()=>knopf.classList.remove("offen"));
}
/* Bauzeiten-Check für alle Modi; Fenster und Regeln laden erst beim ersten Öffnen */
menuePunkt({text:"Bauzeiten-Check",klick:async()=>{
  try{ for(const d of ["css/bauzeiten.css","lib/bauzeiten.js","kern/bauzeiten.js"]) await skriptLaden(d+"?v="+VERSION); bauzeitenZeigen(); }
  catch(e){ status("Bauzeiten-Check nicht geladen. Seite neu laden.","err",6000); } }});
