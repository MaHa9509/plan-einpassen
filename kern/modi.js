"use strict";
/* Modi von UBÜ Maps (Georeferenzierung, später Lärmmessung …): Anmelden, Umschalten, eigene Adresse je Modus (#georef, #laerm).
   Ein Modus meldet sich mit modusAnmelden({id, titel, symbol, start(), ende(), speichern(), laden(daten)}) an,
   optional mit karten:{grund, ebenen, knopf} (kern/kartenwahl.js) und datei(f) für hineingezogene Dateien.
   Modi, die erst beim ersten Öffnen geladen werden, meldet der Kern vorab mit {id, titel, symbol, dateien:[…]} an;
   ihre Dateien rufen dann selbst modusAnmelden() mit den Funktionen auf.
   Reiter (PC) und Knopf in der Karte (Handy) erscheinen erst, wenn es mehr als einen Modus gibt. */
const MODI={};
let modusAktiv=null;
const MODUS_LEER={start(){}, ende(){}, speichern(){ return null; }, laden(){}};

function modusAnmelden(m){
  MODI[m.id]=Object.assign({}, MODUS_LEER, MODI[m.id]||{}, m);
  modusLeiste();
}

async function modusWechseln(id, {adresse=true}={}){
  const m=MODI[id];
  if(!m||id===modusAktiv) return;
  if(m.dateien&&!m.geladen){
    status(`Lade ${m.titel} …`,"info");
    try{ for(const d of m.dateien) await skriptLaden(d+"?v="+VERSION); }
    catch(e){ status(`${m.titel} laden nicht möglich. Seite neu laden.`,"err",8000);
      if(!modusAktiv) modusWechseln(Object.keys(MODI)[0],{adresse:false}); return; }
    MODI[id].geladen=true; status("");
  }
  const alt=MODI[modusAktiv];
  if(alt){ alt.ende(); document.body.classList.remove("modus-"+alt.id); sucheZurueck(); }
  modusAktiv=id;
  document.body.classList.add("modus-"+id);
  const k=MODI[id].karten; kartenWaehlen(typeof k==="function"?k():k);
  MODI[id].start();
  try{ localStorage.setItem("ubue_modus",id); }catch(e){}
  if(adresse&&location.hash!=="#"+id) history.replaceState(null,"","#"+id);
  modusLeiste();
}

/* Reiter am PC (unter dem Titel) und Auswahlknopf oben in der Karte am Handy */
function modusLeiste(){
  const ids=Object.keys(MODI), mehrere=ids.length>1;
  let reiter=$("modi"), knopf=$("modusKnopf");
  if(!mehrere){ if(reiter) reiter.remove(); if(knopf) knopf.remove(); return; }
  if(!reiter){ reiter=document.createElement("nav"); reiter.id="modi"; document.querySelector("#side h1").after(reiter); }
  if(!knopf){ knopf=document.createElement("div"); knopf.id="modusKnopf"; $("mapwrap").appendChild(knopf); }
  const aktiv=MODI[modusAktiv]||MODI[ids[0]];
  reiter.innerHTML=ids.map(id=>`<button data-modus="${id}" class="${id===aktiv.id?"an":""}"><span>${sym(MODI[id].symbol)}</span>${MODI[id].titel}</button>`).join("");
  knopf.innerHTML=`<button class="zu">${sym(aktiv.symbol)} ${aktiv.titel} ▾</button><div class="liste">`+
    ids.map(id=>`<button data-modus="${id}" class="${id===aktiv.id?"an":""}">${sym(MODI[id].symbol)} ${MODI[id].titel}${id===aktiv.id?" ✓":""}</button>`).join("")+"</div>";
  knopf.querySelector(".zu").onclick=()=>knopf.classList.toggle("offen");
  for(const b of [...reiter.querySelectorAll("button"),...knopf.querySelectorAll(".liste button")])
    b.onclick=()=>{ knopf.classList.remove("offen"); modusWechseln(b.dataset.modus); };
  menueBauen();   // Einträge des Menüs ⋯ hängen vom Modus ab (kern/menue.js)
}

/* Start: Modus aus der Adresse (#…), sonst den zuletzt benutzten, sonst den ersten */
function modusStart(){
  const h=location.hash.slice(1);
  let id=MODI[h]?h:null;
  if(!id){ try{ id=localStorage.getItem("ubue_modus"); }catch(e){} }
  if(!MODI[id]) id=Object.keys(MODI)[0];
  modusWechseln(id,{adresse:!!MODI[h]});
}
window.addEventListener("hashchange",()=>{ const h=location.hash.slice(1); if(MODI[h]) modusWechseln(h,{adresse:false}); });
