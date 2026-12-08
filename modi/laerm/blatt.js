"use strict";
/* Lärmmessung: A4-Blatt quer (Karte links, Legende rechts) wie im alten Tool.
   Das Blatt hat eine feste Größe und wird auf das Fenster verkleinert. Bild und Druck sehen dadurch auf jedem Gerät gleich aus.
   Am PC ist das Blatt immer zu sehen, am Handy arbeitet man in der ganzen Karte und schaltet das Blatt mit „Blatt“ ein. */
const LM_BLATT={b:1100,h:778};   // A4 quer, 297 : 210
const LM_MONAT=new Date().toLocaleDateString("de-DE",{month:"long",year:"numeric"});
const lmBlatt=document.createElement("div");
lmBlatt.id="lmBlatt";
lmBlatt.innerHTML=`<div id="lmLegende">
  <div class="t" id="lmLTitel"></div>
  <h3>Legende</h3>
  <h4>Standorte</h4>
  <div class="li"><span class="dot"></span>Baumaschine (A)</div>
  <div class="li"><span class="dot"></span>Immissionsort (I)</div>
  <div class="li"><span class="dot"></span>Messort (M)</div>
  <h4>Arbeitsbereich</h4>
  <div class="li"><span class="ln"></span>Entfernung (in m)</div>
  <div class="stamp" id="lmStand"></div>
  <div class="foot">
    <svg width="22" height="40" viewBox="0 0 22 40"><path d="M11 2 L20 34 L11 27 L2 34 Z" fill="${farbe("weiss")}" stroke="${farbe("text")}" stroke-width="1.4"/><path d="M11 2 L11 27 L2 34 Z" fill="${farbe("text")}"/></svg>
    <div>Kartengrundlage:<br><span id="lmQuelle"></span></div>
  </div>
</div>`;
$("mapwrap").appendChild(lmBlatt);

function lmLegende(){
  $("lmLTitel").textContent=LS.title;
  $("lmStand").textContent="Stand: "+new Date().toLocaleDateString("de-DE");
  $("lmQuelle").textContent="© basemap.de / BKG, "+LM_MONAT+", CC BY 4.0";
}

const lmBlattAn=()=>!isMob()||document.body.classList.contains("lm-blatt");
function lmEinpassen(){
  if(modusAktiv!=="laerm") return;
  if(lmBlattAn()){ const w=$("mapwrap"), s=Math.min((w.clientWidth-24)/LM_BLATT.b,(w.clientHeight-24)/LM_BLATT.h);
    lmBlatt.style.transform=`translate(-50%,-50%) scale(${s})`; }
  else lmBlatt.style.transform="";
  map.invalidateSize();
}
window.addEventListener("resize",lmEinpassen);

/* Karte ins Blatt und wieder zurück */
function lmBlattEin(){ lmBlatt.prepend($("map")); lmEinpassen(); }
function lmBlattAus(){ document.body.classList.remove("lm-blatt"); lmBlatt.style.transform=""; $("mapwrap").prepend($("map")); map.invalidateSize(); }
/* Handy: Blatt zeigen oder ganze Karte */
function lmBlattUmschalten(an){
  document.body.classList.toggle("lm-blatt",an); lmEinpassen();
  document.querySelectorAll('#lmLeiste [data-a="blatt"]').forEach(b=>b.classList.toggle("sel",an));
  if(an) status("So kommt der Ausschnitt aufs Blatt. Karte verschieben und zoomen geht auch hier.","info",5000);
}
