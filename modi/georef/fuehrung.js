"use strict";
/* Georeferenzierung geführt (Standard) oder als Experte (Menü ⋯, wird gemerkt). Rechenteil: lib/fuehrung.js
   Geführt: feste Reihenfolge, Hinweis „Als Nächstes“ mit einer Hauptaktion (PC unter der Werkzeugleiste, Handy über der unteren Leiste),
   Verfahren automatisch, Koordinatensystem aus dem Bundesland, „Weitere Werkzeuge“ eingeklappt, Rückfrage vor dem Speichern bei roter Ampel.
   Experte: keine Nummern, Häkchen und kein „Als Nächstes“, Gruppen frei aufklappbar, alle Einstellungen sichtbar. */
const EXPERTE_KEY="ubue_experte";
let experte=false;
try{ experte=localStorage.getItem(EXPERTE_KEY)==="1"; }catch(e){}

function expertenmodus(an){
  experte=!!an;
  try{ localStorage.setItem(EXPERTE_KEY,experte?"1":""); }catch(e){}
  fuehrungAnwenden();
  status(experte?"Expertenmodus: alle Werkzeuge, ohne feste Reihenfolge.":"Geführter Ablauf: Schritt für Schritt.","ok",4000);
}
menuePunkt({text:"Expertenmodus (alle Werkzeuge, ohne Reihenfolge)",haken:()=>experte,klick:expertenmodus,sichtbar:()=>modusAktiv==="georef"});

function fuehrungAnwenden(){
  document.body.classList.toggle("experte",experte);
  document.querySelectorAll("#side .step .tt").forEach(e=>{ if(!e.dataset.gefuehrt) e.dataset.gefuehrt=e.textContent;
    e.textContent=experte&&e.dataset.experte||e.dataset.gefuehrt; });
  if(!experte){ const offen=STEPS.findIndex(s=>!s.classList.contains("zu")); openStep(offen<0?0:offen); }   // wieder nur ein Schritt offen
  updateSums();
}

/* Einstellungen, die im geführten Ablauf eine Voreinstellung haben, nur zeigen, wenn sie davon abweichen */
function einstellungenZeigen(){
  $("gcpVerfahren").style.display=experte||$("gcpMethod").value!=="auto"?"":"none";
  $("moreTools").style.display=experte||$("whiteOn").checked||!$("keepShape").checked?"":"none";
}

/* ---- Als Nächstes ---- */
const fuehrungEl=document.createElement("div"); fuehrungEl.id="fuehrung";
fuehrungEl.innerHTML=`<div id="fuehrungText"></div><button id="fuehrungKnopf"></button>`;
function fuehrungPlatz(){ if(isMob()) $("mapwrap").appendChild(fuehrungEl); else $("toolbar").after(fuehrungEl); }
matchMedia("(max-width:820px)").addEventListener("change",fuehrungPlatz);
fuehrungPlatz();
let fuehrungAktion="";
function fuehrungZeigen(){
  let n=experte?null:naechsterSchritt({plan:!!src,eingepasst:fitDone||gcps.length>0,punkte:gcps.length,setzen:gcpMode});
  if(n&&n.aktion==="speichern"&&!isMob()&&!STEPS[4].classList.contains("zu")) n=null;   // Schritt offen: dort ist „GeoTIFF speichern“ die Hauptaktion
  fuehrungEl.style.display=n?"":"none"; if(!n) return;
  fuehrungAktion=n.aktion; $("fuehrungText").textContent=n.text; $("fuehrungKnopf").textContent=n.knopf;
}
$("fuehrungKnopf").onclick=()=>{
  const mob=isMob();
  if(fuehrungAktion==="plan"){ if(mob) document.querySelector('#mobbar [data-a="plan"]').click(); else { openStep(1); $("file").click(); } }
  else if(fuehrungAktion==="eingepasst"){ fitDone=true; updateSums(); if(!mob) openStep(3); }
  else if(fuehrungAktion==="punkte") setGcpMode(true);
  else if(fuehrungAktion==="speichern"){ if(mob) openSheet("speichern"); else openStep(4); }
};

/* ---- Ampel im Schritt Speichern ---- */
const ampelJetzt=()=>ampel(residuals(),$("gcpMethod").value);
function ampelZeigen(){
  const el=$("ampel");
  if(!src||!corners.length){ el.className=""; el.textContent=""; return; }
  const a=ampelJetzt(); el.className="ampel "+a.stufe; el.textContent=a.text;
}
/* Geführt: vor dem Speichern bei roter Ampel nachfragen (läuft vor den Klick-Funktionen der Knöpfe) */
["exportBtn","kmzBtn","projBtn"].forEach(id=>$(id).addEventListener("click",e=>{
  if(experte||!src) return;
  const a=ampelJetzt();
  if(a.stufe==="rot"&&!confirm(a.text+"\n\nTrotzdem speichern?")) e.stopImmediatePropagation();
},true));

/* Wird bei jeder Änderung über updateSums() (modi/georef/schritte.js) aufgerufen */
function fuehrungAktualisieren(){ einstellungenZeigen(); fuehrungZeigen(); ampelZeigen(); }
fuehrungAnwenden();
