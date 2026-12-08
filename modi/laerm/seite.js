"use strict";
/* Lärmmessung: Seitenfeld (Kopf, Punkte, Messwerte, Entfernungskorrektur, Speichern) und Tabellen */
const lmSeite=document.createElement("div");
lmSeite.id="lmSeite";
lmSeite.innerHTML=`
<section class="lsek" data-k="ort"><h2>Kopf und Ort</h2>
  <div class="lbl">Titel / Ort (Zeilenumbruch erlaubt)</div><textarea id="lmTitel" rows="3"></textarea>
  <div class="lbl">Adresse suchen</div><div id="lmSuche"></div>
  <div class="lbl">Kartengrundlage</div>
  <select id="lmBasisWahl"><option value="bm">basemap.de farbig</option><option value="bmg">basemap.de grau</option></select>
</section>
<section class="lsek" data-k="punkte"><h2>Punkte setzen</h2>
  <div class="row lmTypen"><button class="sec" data-lm-setzen="A">Baumaschine (A)</button><button class="sec" data-lm-setzen="I">Immissionsort (I)</button><button class="sec" data-lm-setzen="M">Messort (M)</button></div>
  <div class="hint">Typ wählen, dann in die Karte klicken. Punkte lassen sich verschieben.</div>
  <table class="lmTab"><tbody id="lmListe"></tbody></table>
</section>
<section class="lsek" data-k="werte"><h2>Maschinen und Messwerte</h2>
  <div class="hint">Je Maschine: Messort und dort gemessener Pegel dieser Maschine (z. B. Einzelmessung bei Betrieb nur dieser Maschine). Mehrere Maschinen dürfen denselben Messort haben.</div>
  <div id="lmMasch"></div>
  <div class="lbl">Entfernungslinien zu den Immissionsorten</div>
  <select id="lmLinien"><option value="all">von allen Maschinen</option><option value="max">nur von der lautesten Maschine je IO</option></select>
  <h2>Entfernungskorrektur</h2>
  <select id="lmK"><option value="20">Punktquelle: 20·lg(sI/sM), −6 dB je Abstandsverdopplung</option><option value="10">Linienquelle: 10·lg(sI/sM), −3 dB je Abstandsverdopplung</option></select>
  <div class="hint">Je Maschine: ΔL = k·lg(s<sub>I</sub>/s<sub>M</sub>) mit s<sub>M</sub> = Abstand Maschine–Messort, s<sub>I</sub> = Abstand Maschine–IO; L<sub>I</sub> = L<sub>M</sub> − ΔL. Mehrere Maschinen: energetische Summe. Richtwerte nach AVV Baulärm Nr. 3.1.1, Maßnahmen ab mehr als 5 dB Überschreitung nach Nr. 4.1.</div>
  <div id="lmKorr"></div>
</section>
<section class="lsek" data-k="sichern"><h2>Speichern</h2>
  <button id="lmPng">Bild speichern (PNG)</button>
  <div class="row"><button class="sec" id="lmBildKopie">Bild kopieren</button><button class="sec" id="lmDruck">Drucken / PDF</button></div>
  <div class="row"><button class="sec" id="lmTabKopie">Tabelle kopieren</button></div>
  <div class="row"><button class="sec" id="lmSpeichern">Projekt speichern</button><button class="sec" id="lmLaden">Projekt laden</button></div>
  <input type="file" id="lmDatei" accept=".json" hidden>
  <div class="hint">Der Stand wird zusätzlich automatisch im Browser gespeichert. Projekte aus dem alten Lärm-Tool lassen sich hier laden. <a href="#" id="lmReset">Alles zurücksetzen</a></div>
</section>`;
$("side").appendChild(lmSeite);

function lmListe(){
  const ord={A:0,M:1,I:2}, pts=[...LS.pts].sort((x,y)=>ord[x.type]-ord[y.type]||x.id-y.id);
  $("lmListe").innerHTML=pts.length?pts.map(p=>`<tr><td>${p.type}</td>
    <td><input type="text" data-id="${p.id}" data-f="name" value="${lmEsc(p.name)}"></td>
    <td><button class="lmDel" data-del="${p.id}" title="Löschen" aria-label="Löschen">✕</button></td></tr>`).join("")
    :'<tr><td class="hint">Noch keine Punkte gesetzt.</td></tr>';
}
function lmMaschinen(){
  const ms=lmVon("M"), as=lmVon("A");
  $("lmMasch").innerHTML=!as.length?'<div class="hint">Baumaschine (A) setzen.</div>':
    `<table class="lmTab"><thead><tr><th>Maschine</th><th>Messort</th><th class="n">s<sub>M</sub> [m]</th><th>L<sub>M</sub> [dB(A)]</th></tr></thead><tbody>`+
    as.map(a=>{ const m=lmById(a.mp); return `<tr><td>${lmEsc(a.name)}</td>
      <td><select data-id="${a.id}" data-f="mp"><option value="">–</option>${ms.map(x=>`<option value="${x.id}" ${x.id===a.mp?"selected":""}>${lmEsc(x.name)}</option>`).join("")}</select></td>
      <td class="n">${m?lmFmt(lmDist(a,m)):"–"}</td>
      <td><input type="text" inputmode="decimal" data-id="${a.id}" data-f="lm" value="${lmEsc(a.lm)}" placeholder="72,4"></td></tr>`; }).join("")+
    "</tbody></table>"+(ms.length?"":'<div class="hint">Messort (M) setzen, um die Korrektur zu berechnen.</div>');
}
const lmVorz=d=>d==null?"–":(d>=0?"−":"+")+lmFmt(Math.abs(d));
function lmUrteil(x){
  if(x.irw==null) return "";
  const u=x.ue==null?"":x.ue>5?`<span class="bad">Überschreitung ${lmFmt(x.ue)} dB, mehr als 5 dB: Maßnahmen prüfen (Nr. 4.1)</span>`
    :x.ue>0?`<span class="bad">Überschreitung ${lmFmt(x.ue)} dB</span>`:`<span class="lmOk">eingehalten (${lmFmt(x.ue)} dB)</span>`;
  return `<span class="hint">IRW ${x.irw} dB(A)</span> ${u}`;
}
function lmKorrektur(){
  const r=lmErgebnisse(), mehr=lmVon("A").length>1;
  $("lmKorr").innerHTML=!r.length?'<div class="hint">Immissionsort (I) setzen.</div>':
    `<table class="lmTab"><thead><tr><th>IO / Maschine</th><th class="n">s<sub>M</sub></th><th class="n">s<sub>I</sub></th><th class="n">ΔL</th><th class="n">L<sub>I</sub></th></tr></thead><tbody>`+
    r.map(x=>`<tr><td colspan="5" class="lmIo"><b>${lmEsc(x.i.name)}</b></td></tr>`+
      x.parts.map(y=>`<tr><td class="lmEin">${lmEsc(y.a.name)}${y.m?"":' <span class="hint">(kein Messort)</span>'}</td>
        <td class="n">${lmFmt(y.sM)}</td><td class="n">${lmFmt(y.sI)}</td><td class="n">${lmVorz(y.dL)}</td><td class="n">${lmFmt(y.li)}</td></tr>`).join("")+
      (mehr?`<tr><td class="lmEin" colspan="4"><b>Summe (energetisch)</b>${x.incomplete&&x.sum!=null?' <span class="hint">unvollständig</span>':""}</td><td class="n"><b>${lmFmt(x.sum)}</b></td></tr>`:"")+
      `<tr><td colspan="5"><div class="row"><select data-id="${x.i.id}" data-f="gebiet">${LAERM_RICHTWERTE.map((g,k)=>`<option value="${k}" ${k==x.i.gebiet?"selected":""}>${g[0]}${g[1]?` (${g[1]}/${g[2]})`:""}</option>`).join("")}</select>
      <select data-id="${x.i.id}" data-f="zeit" class="fix"><option value="tag" ${x.i.zeit!=="nacht"?"selected":""}>tags</option><option value="nacht" ${x.i.zeit==="nacht"?"selected":""}>nachts</option></select></div>
      ${lmUrteil(x)}${x.incomplete&&x.sum!=null?'<br><span class="bad">Nicht für alle Maschinen liegt ein Messwert vor.</span>':""}</td></tr>`).join("")+
    "</tbody></table><div class=\"hint\">Abstände in m, Pegel in dB(A).</div>";
}

/* Alles neu zeichnen und speichern */
function lmAlles(){
  if(document.activeElement!==$("lmTitel")) $("lmTitel").value=LS.title;
  $("lmK").value=LS.k; $("lmLinien").value=LS.lines; $("lmBasisWahl").value=LM_BASIS[LS.base]?LS.base:"bm";
  lmLegende(); lmZeichnen(); lmListe(); lmMaschinen(); lmKorrektur(); lmSpeichern();
}

/* Eingaben */
lmSeite.addEventListener("change",e=>{
  const t=e.target, p=lmById(+t.dataset.id), f=t.dataset.f;
  if(p&&f){ p[f]=f==="mp"?(t.value?+t.value:null):(f==="gebiet"?+t.value:t.value); lmAlles(); }
});
lmSeite.addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b) return;
  if(b.dataset.lmSetzen){ lmSetzenUm(b.dataset.lmSetzen); if(isMob()) closeSheet(); return; }
  if(!b.dataset.del) return;
  const id=+b.dataset.del; LS.pts=LS.pts.filter(p=>p.id!==id);
  LS.pts.forEach(p=>{ if(p.mp===id) p.mp=null; });
  lmAlles();
});
$("lmTitel").addEventListener("input",()=>{ LS.title=$("lmTitel").value; lmLegende(); lmSpeichern(); });
$("lmK").onchange=()=>{ LS.k=+$("lmK").value; lmAlles(); };
$("lmLinien").onchange=()=>{ LS.lines=$("lmLinien").value; lmAlles(); };
$("lmBasisWahl").onchange=()=>{ LS.base=$("lmBasisWahl").value; grundkarteFestlegen(lmBasis()); lmAlles(); };
$("lmSpeichern").onclick=lmProjektSpeichern;
$("lmLaden").onclick=()=>$("lmDatei").click();
$("lmDatei").onchange=e=>{ const f=e.target.files[0]; if(f) lmDateiLaden(f); e.target.value=""; };
$("lmReset").onclick=e=>{
  e.preventDefault(); if(!confirm("Alle Punkte, Messwerte und den Titel löschen?")) return;
  if(lmSetzen) lmSetzenUm(lmSetzen);
  LS=lmNeu(); grundkarteFestlegen(lmBasis()); lmAlles(); status("Lageplan zurückgesetzt.","ok",4000);
};
