"use strict";
/* Fenster „Bauzeiten-Check“ (⋯-Menü, wird beim ersten Öffnen geladen): Maßnahme, Zeitraum und Land → Sperrfristen
   und Hinweise mit Paragraf, „Angaben kopieren“ als Zeile fürs Protokoll. Regeln und Rechnung in lib/bauzeiten.js */
const bzFenster=document.createElement("div"); bzFenster.id="bzFenster";
bzFenster.innerHTML=`<div class="bzBox" role="dialog" aria-label="Bauzeiten-Check">
  <div class="lpHead"><span>Bauzeiten-Check</span><button id="bzZu" aria-label="Schließen">✕</button></div>
  <label>Maßnahme<select id="bzMass">${BZ_MASSNAHMEN.map(m=>`<option value="${m.id}">${m.name}</option>`).join("")}</select></label>
  <div class="row"><label>von<input type="date" id="bzVon"></label><label>bis<input type="date" id="bzBis"></label></div>
  <label>Bundesland<select id="bzLand">${Object.entries(LAENDER).map(([k,l])=>`<option value="${k}">${l.name}</option>`).join("")}</select></label>
  <div id="bzErg"></div>
  <div class="hint">Landesregeln hinterlegt für Bayern, Brandenburg, Mecklenburg-Vorpommern und Schleswig-Holstein. Baumschutzsatzungen der Gemeinden und die Bauzeitenregelung aus LBP, saP und Genehmigung gehen vor. Nur zur Orientierung.</div>
  <div class="row"><button id="bzKopie">Angaben kopieren</button></div></div>`;
document.body.appendChild(bzFenster);
const bzZu=()=>bzFenster.classList.remove("open");
$("bzZu").onclick=bzZu;
bzFenster.addEventListener("click",e=>{ if(e.target===bzFenster) bzZu(); });
const bzWerte=()=>{ const m=$("bzMass").value, von=$("bzVon").value, bis=$("bzBis").value;
  return {name:BZ_MASSNAHMEN.find(x=>x.id===m).name,von,bis,treffer:bauzeitPruefen(m,von,bis,$("bzLand").value)}; };
function bzZeichnen(){
  const {von,bis,treffer}=bzWerte(), d=x=>x.split("-").reverse().join(".");
  if(!von||!bis||bis<von){ $("bzErg").innerHTML=`<div class="hint">Zeitraum wählen (bis nicht vor von).</div>`; return; }
  $("bzErg").innerHTML=treffer.length?treffer.map(t=>`<div class="bzT ${t.stufe}"><b>${t.stufe==="rot"?"Verbot":"Hinweis"} ${t.ganzjaehrig?"ganzjährig":t.tage.map(x=>d(x.von)+"–"+d(x.bis)).join(", ")}</b> · ${esc(t.norm)}
    <br>${esc(t.text)}${t.ausnahmen?`<br><span class="hint">Ausnahmen: ${esc(t.ausnahmen)}</span>`:""}</div>`).join("")
    :`<div class="bzT">Keine Sperrfrist für diese Maßnahme im Zeitraum.</div>`;
}
["bzMass","bzVon","bzBis","bzLand"].forEach(id=>$(id).addEventListener("input",bzZeichnen));
$("bzKopie").onclick=async()=>{ const w=bzWerte(); if(!w.von||!w.bis) return;
  try{ await navigator.clipboard.writeText(bauzeitText(w.name,w.von,w.bis,w.treffer)); status("Angaben kopiert.","ok",3000); }
  catch(e){ status("Kopieren nicht möglich. Text markieren und mit Strg+C kopieren.","err",3000); } };
function bauzeitenZeigen(){
  if(!$("bzVon").value){ const h=new Date().toISOString().slice(0,10); $("bzVon").value=h; $("bzBis").value=h; }
  const k=landAt(map.getCenter())||land; if(k&&LAENDER[k]) $("bzLand").value=k;
  bzZeichnen(); bzFenster.classList.add("open");
}
