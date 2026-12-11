"use strict";
/* Karten: Knopf „Was sehe ich?“ in der Karte (PC unter dem GPS-Knopf, Handy unten rechts). Klappt die Legende der eingeschalteten
   Schutzgebiete auf (Bild des Dienstes bzw. des Landes, schutzLegUrl in schutz.js), dazu die Grundkarte. Inhalt bei jedem Öffnen neu. */
const LegKnopf=L.Control.extend({options:{position:"topleft"},
  onAdd(){ const d=L.DomUtil.create("div","leaflet-bar legBar");
    d.innerHTML=`<a href="#" id="legKnopf" role="button" title="Was sehe ich? (Legende)" aria-expanded="false">${sym("eye")}</a><div id="legInhalt"></div>`;
    L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d);
    L.DomEvent.on(d.querySelector("a"),"click",e=>{ L.DomEvent.preventDefault(e); legendeAuf(!d.classList.contains("auf")); });
    return d; }});
const legKnopf=new LegKnopf();
function legendeAuf(an){
  const d=legKnopf.getContainer(); if(!d) return;
  d.classList.toggle("auf",an); $("legKnopf").setAttribute("aria-expanded",String(an)); if(!an) return;
  const ks=schutzAktiv(), grund=(baseEntries().find(([k])=>k===currentBase)||[])[1]||"";
  $("legInhalt").innerHTML=`<div class="lpHead"><span>Was sehe ich?</span></div>
    <div class="hint">Grundkarte: ${String(grund).replace(/­/g,"")}${currentBase==="hist"&&$("histHinweis")?". "+esc($("histHinweis").textContent):""}</div>
    ${ks.length?ks.map(k=>{ const u=schutzLegUrl(k);
      return `<div class="legZeile"><b>${esc(k.name)}</b> <span class="hint">${esc(k.recht)}</span>${u?`<img class="schutzLegVoll" alt="" src="${u}" onerror="this.remove()">`:""}</div>`; }).join("")
      :`<div class="hint">Keine Schutzgebiete eingeschaltet (Abschnitt „Schutzgebiete und Restriktionen“).</div>`}`;
}
function legendeModus(an){ if(an) legKnopf.setPosition(isMob()?"bottomright":"topleft").addTo(map); else legKnopf.remove(); }
schutzAbschnitt.addEventListener("change",()=>{ const d=legKnopf.getContainer(); if(d&&d.classList.contains("auf")) legendeAuf(true); });
