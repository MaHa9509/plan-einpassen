"use strict";
/* Grundlagen: Länderdienste, Länderrahmen, Koordinatensysteme, Hilfsfunktionen, Statuszeile, Seitenzoom sperren */
/* Kartendienste der Länder: dienste/laender.js (wird von der Action „Kartendienste prüfen“ überwacht) */
const LAENDER = window.LAENDER_DIENSTE||{};


/* Ungefähre Rahmen der Länder (Süd, West, Nord, Ost) für „alle Bundesländer“: nur Dienste im Ausschnitt werden geladen */
const LAENDER_BOX={BW:[47.5,7.48,49.82,10.52],BY:[47.25,8.95,50.58,13.86],BE:[52.32,13.07,52.69,13.78],BB:[51.35,11.24,53.57,14.79],
  HB:[53.0,8.46,53.62,9.0],HH:[53.38,8.08,53.98,10.34],HE:[49.37,7.75,51.67,10.26],MV:[53.09,10.57,54.7,14.43],NI:[51.27,6.63,53.9,11.62],
  NW:[50.3,5.85,52.54,9.48],RP:[48.95,6.09,50.95,8.53],SL:[49.09,6.34,49.65,7.42],SN:[50.15,11.85,51.7,15.06],ST:[50.92,10.54,53.05,13.21],
  SH:[53.35,7.85,55.07,11.33],TH:[50.19,9.86,51.66,12.67]};
proj4.defs("EPSG:25832","+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
proj4.defs("EPSG:25833","+proj=utm +zone=33 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
/* Version aus der Adresse dieses Skripts (?v=…, gesetzt in index.html), für nachgeladene Dateien */
const VERSION=(document.currentScript&&new URL(document.currentScript.src).searchParams.get("v"))||"";
/* Skript nachladen (einmal je Adresse): für pdf.js und Modi, die erst beim ersten Öffnen gebraucht werden */
const skriptLaden=(()=>{ const geladen={}; return src=>geladen[src]||(geladen[src]=new Promise((ok,fehler)=>{
  const css=/\.css(\?|$)/.test(src), s=document.createElement(css?"link":"script");   // auch Stildateien (.css)
  if(css){ s.rel="stylesheet"; s.href=src; } else s.src=src; s.onload=ok;
  s.onerror=()=>{ delete geladen[src]; fehler(new Error("Nicht ladbar: "+src)); }; document.head.appendChild(s); })); })();
/* pdf.js erst beim Öffnen eines PDF laden */
async function pdfjsLaden(){ await skriptLaden("vendor/pdfjs-3.11.174/pdf.min.js");
  pdfjsLib.GlobalWorkerOptions.workerSrc="vendor/pdfjs-3.11.174/pdf.worker.min.js"; return pdfjsLib; }

const $=id=>document.getElementById(id);
const TOUCH=matchMedia("(pointer:coarse)").matches;
/* Seitenzoom sperren: Zoomen nur in der Karte */
["gesturestart","gesturechange","gestureend"].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
document.addEventListener("touchmove",e=>{ if(e.touches.length>1&&!e.target.closest("#map")) e.preventDefault(); },{passive:false});
document.addEventListener("wheel",e=>{ if(e.ctrlKey&&!e.target.closest("#map")) e.preventDefault(); },{passive:false});
document.addEventListener("keydown",e=>{ if((e.ctrlKey||e.metaKey)&&["+","-","=","0"].includes(e.key)) e.preventDefault(); });
const MAXPX=TOUCH?4000:6000;   // Handys begrenzen die Bildgröße im Browser
let statusTimer=null;
function status(msg,kind,ms){ const s=$("status"); s.textContent=msg||""; s.className=msg?kind:"";
  clearTimeout(statusTimer); if(msg&&ms) statusTimer=setTimeout(()=>status(""),ms); }

/* Unerwartete Fehler nicht verschlucken: Meldung in der Statuszeile (je Text einmal), Einzelheiten in der Konsole */
const fehlerGemeldet=new Set();
function fehlerMelden(e){
  const g=e&&("reason" in e?e.reason:e.error||e), t=String((g&&g.message)||g||e.message||"unbekannt");
  if(/ResizeObserver|^Script error/.test(t)||fehlerGemeldet.has(t)) return;
  fehlerGemeldet.add(t);
  status(`Unerwarteter Fehler (${t}). Falls etwas nicht reagiert, Seite neu laden; der letzte Stand bleibt im Browser.`,"err",12000);
}
window.addEventListener("error",fehlerMelden);
window.addEventListener("unhandledrejection",fehlerMelden);
/* Ergebnisse im Browser merken (localStorage). Geht das nicht (Speicher voll, privates Fenster), einmal deutlich melden statt still zu verlieren */
let merkenGemeldet=false;
function merken(k,v){
  try{ localStorage.setItem(k,typeof v==="string"?v:JSON.stringify(v)); return true; }
  catch(e){ console.warn("Merken nicht möglich",k,e);
    if(!merkenGemeldet){ merkenGemeldet=true; status("Speichern im Browser nicht möglich (Speicher voll oder privates Fenster). Ergebnisse als Datei sichern.","warn",10000); }
    return false; }
}
