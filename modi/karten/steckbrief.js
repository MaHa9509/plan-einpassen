"use strict";
/* Karten: Steckbrief „Schutzgebiete an dieser Stelle“ für den UBB-Bericht. Fragt alle Kategorien ab, auch ausgeschaltete,
   und zeigt je Kategorie: betroffen (mit Name, Zone, Kennung), kein Gebiet oder nicht geprüft; dazu Rechtsgrundlage, Quelle,
   Abfragedatum und was es nicht als Karte gibt. Kopieren (Tabelle für Word, sonst Text) und Drucken bzw. PDF.
   Start über „Stelle prüfen“, „Hier prüfen“ oder langes Drücken (pruefen.js) oder den Knopf im Fenster „Gebiete hier“. Teilen, wo der Browser es kann. Rechenteil: lib/steckbrief.js */
const sbFenster=document.createElement("div"); sbFenster.id="sbFenster";
sbFenster.innerHTML=`<div class="sbBox" role="dialog" aria-label="Steckbrief"><div class="lpHead"><span>Steckbrief</span>
  <button id="sbZu" aria-label="Schließen">✕</button></div><div id="sbInhalt"></div>
  <div class="row"><button id="sbKopie">Kopieren für den Bericht</button><button id="sbDruck" class="sec fix">${sym("printer")} Drucken, PDF</button>
  ${navigator.share?`<button id="sbTeilen" class="sec fix">${sym("share-2")} Teilen</button>`:""}</div></div>`;
document.body.appendChild(sbFenster);
let sbDaten=null;
const sbZu=()=>{ sbFenster.classList.remove("open"); document.body.classList.remove("druck-steckbrief"); };
$("sbZu").onclick=sbZu;
sbFenster.addEventListener("click",e=>{ if(e.target===sbFenster) sbZu(); });

/* Stelle als Text: Grad und UTM der Zone des Landes */
function sbStelle(ll){
  const k=landAt(ll), ep=k&&LAENDER[k]?LAENDER[k].epsg:(ll.lng<12?25832:25833), u=proj4("EPSG:4326","EPSG:"+ep,[ll.lng,ll.lat]);
  const g=(v,n)=>v.toLocaleString("de-DE",{minimumFractionDigits:n,maximumFractionDigits:n}), m=v=>Math.round(v).toLocaleString("de-DE");
  return {stelle:`${g(ll.lat,5)}° N, ${g(ll.lng,5)}° O; UTM ${ep===25832?"32":"33"}N E ${m(u[0])}, N ${m(u[1])}`,land:k&&LAENDER[k]?LAENDER[k].name:"",
    bauzeiten:bauzeitSperrfristen(k)};   // Sperrfristen des Landes (lib/bauzeiten.js)
}

async function steckbriefErstellen(ll){
  status("Steckbrief wird erstellt, alle Kategorien werden abgefragt …","info");
  const erg=await Promise.all(SD.kategorien.map(schutzKat).map(k=>k.gestoert?{k,gestoert:true,gebiete:[]}:schutzAbfrage(k,ll,Math.max(map.getZoom(),16))));
  sbAnzeigen(sbStelle(ll),erg);
}
/* Ergebnis je Kategorie ({k, quelle, gebiete, fehler, …}, auch von modi/karten/betroffen.js) ins Fenster; kopf = {stelle, land, hinweis} */
function sbAnzeigen(kopf,erg){
  const gruppe=id=>(SD.gruppen.find(g=>g.id===id)||{}).name||"";
  const zeilen=steckbriefOrdnen(erg.map(r=>steckbriefZeile({...r,gruppe:gruppe(r.k.gruppe),kategorie:r.k.name,recht:r.k.recht,
    quelle:r.quelle||(SD.dienste[r.k.dienst]||{}).quelle})));
  const hinweise=SD.gruppen.filter(g=>g.hinweis).map(g=>`${g.name}: ${g.hinweis}`);
  kopf.datum=new Date().toLocaleString("de-DE",{dateStyle:"medium",timeStyle:"short"});
  sbDaten={kopf,zeilen,hinweise};
  $("sbInhalt").innerHTML=steckbriefHtml(kopf,zeilen,hinweise);
  sbFenster.classList.add("open"); status("");
  const offen=zeilen.filter(z=>z.stufe==="offen").length;
  if(offen) status(`${offen} Kategorien nicht geprüft (Dienst gestört, fehlt oder antwortet in diesem Browser nicht).`,"warn",6000);
}
$("sbKopie").onclick=async()=>{
  if(!sbDaten) return;
  const {kopf,zeilen,hinweise}=sbDaten, text=steckbriefText(kopf,zeilen,hinweise);
  try{
    if(window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([steckbriefHtml(kopf,zeilen,hinweise)],{type:"text/html"}),
      "text/plain":new Blob([text],{type:"text/plain"})})]);
    else await navigator.clipboard.writeText(text);
    status("Steckbrief kopiert. In Word oder E-Mail einfügen.","ok",4000);
  }catch(e){ console.warn(e); status("Kopieren nicht möglich. Mit „Drucken, PDF“ sichern.","warn",6000); }
};
/* Teilen (Handy: Mail, Messenger) als Text, nur wo der Browser es kann */
if($("sbTeilen")) $("sbTeilen").onclick=async()=>{ if(!sbDaten) return; const {kopf,zeilen,hinweise}=sbDaten;
  try{ await navigator.share({title:"Steckbrief Schutzgebiete",text:steckbriefText(kopf,zeilen,hinweise)}); }catch(e){ if(e.name!=="AbortError") status("Teilen nicht möglich. Kopieren nutzen.","warn",5000); } };
$("sbDruck").onclick=()=>{ document.body.classList.add("druck-steckbrief"); print(); };
addEventListener("afterprint",()=>document.body.classList.remove("druck-steckbrief"));

/* Werkzeug: Stelle anklicken (Klicks gehören dann dem Steckbrief, kern/karte.js klickWerkzeug) */
function sbWerkzeug(an){
  klickWerkzeug=an?"steckbrief":""; map.getContainer().classList.toggle("msKreuz",an);
  if(an){ closeSheet(); status(`Stelle für den Steckbrief in die Karte ${TOUCH?"tippen":"klicken. Esc bricht ab"}.`,"info"); } else status("");
}
map.on("click",e=>{ if(klickWerkzeug!=="steckbrief") return; sbWerkzeug(false); steckbriefErstellen(e.latlng); });
document.addEventListener("keydown",e=>{ if(e.key!=="Escape") return; if(klickWerkzeug==="steckbrief") sbWerkzeug(false); else if(sbFenster.classList.contains("open")) sbZu(); });
