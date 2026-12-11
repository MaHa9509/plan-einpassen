"use strict";
/* Karten: Seitenfeld (Ortssuche, Prüfen aus modi/karten/pruefen.js, Schutzgebiete aus modi/karten/schutz.js, Messen und Standpunkte aus messen.js
   und standpunkte.js, Speichern aus modi/karten/ausschnitt.js), Handy-Leiste, Anmeldung. Grundkarte und Ebenen liegen im gemeinsamen Feld „Karte“.
   Am PC sind die Abschnitte unter „Ort finden“ aufklappbar, immer nur einer offen; am Handy zeigt die untere Leiste je einen als Blatt. */
const kaSeite=document.createElement("div");
kaSeite.id="kaSeite";
kaSeite.innerHTML=`<section class="lsek" data-k="ort"><h2>Ort finden</h2><div id="kaSuche"></div>
  <div class="hint">Auch Bahn-km, z. B. „6107 km 23,4“. Grundkarte und Ebenen über „${sym("layers")} Karte“.</div></section>`;
const kaGebiete=document.createElement("section"); kaGebiete.className="lsek"; kaGebiete.dataset.k="gebiete";
kaGebiete.innerHTML="<h2>Schutzgebiete und Restriktionen</h2>"; kaGebiete.appendChild(schutzAbschnitt);
kaSeite.appendChild(kaGebiete); schutzListe();
/* Übersicht „Was geht in welchem Bundesland“ (modi/karten/uebersicht.js), erst beim ersten Öffnen geladen */
const kaStand=document.createElement("a"); kaStand.href="#"; kaStand.className="link"; kaStand.textContent="Was geht in welchem Bundesland";
kaStand.onclick=async e=>{ e.preventDefault();
  try{ for(const d of ["css/uebersicht.css","lib/laenderstand.js","modi/karten/uebersicht.js"]) await skriptLaden(d+"?v="+VERSION); uebersichtZeigen(); }
  catch(x){ status("Übersicht nicht ladbar. Seite neu laden.","err",5000); } };
kaGebiete.appendChild(kaStand);
kaSeite.appendChild(spAbschnitt);
$("side").appendChild(kaSeite);
/* PC: Abschnitt auf- und zuklappen (Überschrift anklicken), immer nur einer offen; „Ort finden“ bleibt offen */
function kaAuf(k){
  kaSeite.querySelectorAll(".lsek").forEach(s=>{ if(s.dataset.k!=="ort") s.classList.toggle("zu",s.dataset.k!==k); });
  try{ localStorage.setItem("ubue_ka_auf",k); }catch(e){}
}
kaSeite.addEventListener("click",e=>{ const h=e.target.closest(".lsek > h2"); if(!h||isMob()) return;
  const s=h.parentNode; if(s.dataset.k!=="ort") kaAuf(s.classList.contains("zu")?s.dataset.k:""); });

const kaLeiste=document.createElement("nav");
kaLeiste.id="kaLeiste"; kaLeiste.className="mobbar";
kaLeiste.innerHTML=[["ort",sym("search"),"Ort"],["pruefen",sym("crosshair"),"Prüfen"],["gebiete",sym("leaf"),"Gebiete"],["karte",sym("layers"),"Karte"],["sichern",sym("download"),"Sichern"]]
  .map(([a,s,t])=>`<button data-a="${a}"><span>${s}</span>${t}</button>`).join("");
const KA_SHEETS={ort:"Ort finden",pruefen:"Prüfen und Messen",gebiete:"Gebiete und Restriktionen",sichern:"Ausschnitt speichern"};
const KA_TEILE={pruefen:["pruefen","messen"]};   // Blatt „Prüfen“ zeigt auch Messen und Standpunkte
document.body.appendChild(kaLeiste);
kaLeiste.onclick=e=>{
  const b=e.target.closest("button"); if(!b) return;
  if(b.dataset.a==="karte"){ closeSheet(); setLayerPanel(!$("layerPanel").classList.contains("open")); return; }
  const a=b.dataset.a, side=$("side"); if(side.dataset.open===a){ closeSheet(); return; }
  closeSheet(); setLayerPanel(false); $("sheetTitle").textContent=KA_SHEETS[a]; side.classList.add("open"); side.dataset.open=a;
  kaSeite.querySelectorAll(".lsek").forEach(s=>s.classList.toggle("show",(KA_TEILE[a]||[a]).includes(s.dataset.k)));
  b.classList.add("sel"); if(a==="ort") setTimeout(()=>$("q").focus(),60);
};

/* Eigener Plan aus der Georeferenzierung, zuschaltbar (Feld „Karte“); zu Beginn aus, die Wahl bleibt gespeichert (css/basis.css) */
const PLAN_KARTE="ubue_plan_karte";
function planKarteZeigen(){
  document.body.classList.toggle("plan-da",!!src);
  $("planChk").checked=localStorage.getItem(PLAN_KARTE)==="1";
  document.body.classList.toggle("plan-karte",$("planChk").checked);
}
$("planChk").addEventListener("change",e=>{ localStorage.setItem(PLAN_KARTE,e.target.checked?"1":"0"); planKarteZeigen(); });

modusAnmelden({id:"karten",
  start(){ planKarteZeigen(); sucheNach($("kaSuche")); schutzListe(); schutzZeigen(true); spEbene.addTo(map); spZeigen(); gpsModus(true); legendeModus(true); pkModus(true);
    let auf="pruefen"; try{ auf=localStorage.getItem("ubue_ka_auf")??"pruefen"; }catch(e){} kaAuf(auf); },   // Karte zuerst: Feld „Karte“ bleibt zu
  ende(){ closeSheet(); setLayerPanel(false); schutzZeigen(false); msStart(""); map.removeLayer(spEbene); gpsModus(false); legendeModus(false); pkModus(false); }
});
