"use strict";
/* Lärmmessung: Handy-Leiste, Start und Ende des Modus, Anmeldung mit den Modus-Funktionen */
const lmLeiste=document.createElement("nav");
lmLeiste.id="lmLeiste"; lmLeiste.className="mobbar";
lmLeiste.innerHTML=[["ort","🔍","Ort"],["punkte","📍","Punkte"],["werte","🔢","Werte"],["blatt","📄","Blatt"],["sichern","💾","Sichern"]]
  .map(([a,s,t])=>`<button data-a="${a}"><span>${s}</span>${t}</button>`).join("");
document.body.appendChild(lmLeiste);

/* Handy: ein Abschnitt des Seitenfelds als Blatt von unten */
const LM_SHEETS={ort:"Kopf und Ort",punkte:"Punkte setzen",werte:"Messwerte und Korrektur",sichern:"Speichern"};
function lmSheet(k){
  const side=$("side"); if(side.dataset.open===k){ closeSheet(); return; }
  lmSeite.querySelectorAll(".lsek").forEach(s=>s.classList.toggle("show",s.dataset.k===k));
  $("sheetTitle").textContent=LM_SHEETS[k]; side.classList.add("open"); side.dataset.open=k; side.scrollTop=0;
  lmLeiste.querySelectorAll("button:not([data-a=blatt])").forEach(b=>b.classList.toggle("sel",b.dataset.a===k));
}
lmLeiste.onclick=e=>{
  const b=e.target.closest("button"); if(!b) return;
  if(b.dataset.a!=="blatt") return lmSheet(b.dataset.a);
  closeSheet(); lmBlattUmschalten(!document.body.classList.contains("lm-blatt"));
};

/* Die Ortssuche ist gemeinsam: Im Lärm-Modus steht sie im Abschnitt „Kopf und Ort“ */
const lmSuchZeile=$("q").parentNode, lmSuchOrt={eltern:lmSuchZeile.parentNode,vor:lmSuchZeile.nextSibling};
let lmErsterStart=true;

modusAnmelden({id:"laerm",
  start(){
    lmBlattEin(); $("lmSuche").appendChild(lmSuchZeile);
    if(lmErsterStart){ lmErsterStart=false; lmStandLaden(); }
    grundkarteFestlegen(lmBasis()); lmLayer.addTo(map); lmAlles();
  },
  ende(){
    if(lmSetzen) lmSetzenUm(lmSetzen);
    closeSheet(); map.removeLayer(lmLayer); lmBlattAus(); grundkarteFreigeben();
    lmSuchOrt.eltern.insertBefore(lmSuchZeile,lmSuchOrt.vor);
  },
  speichern(){ return LS; },
  laden:lmProjektOeffnen,
  datei:lmDateiLaden
});
