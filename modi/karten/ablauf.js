"use strict";
/* Karten: Seitenfeld (Ortssuche, Hinweis), Handy-Leiste, Anmeldung. Grundkarte und Ebenen liegen im gemeinsamen Feld „🗂 Karte“. */
const kaSeite=document.createElement("div");
kaSeite.id="kaSeite";
kaSeite.innerHTML=`<h2>Ort finden</h2><div id="kaSuche"></div>
  <div class="hint">Grundkarte und Ebenen über „🗂 Karte“ oben rechts in der Karte: amtliche Luftbilder und Flurstücke aller Länder,
  basemap.de, OpenStreetMap, TopPlus, Straßen und Ortsnamen, Bahnstrecken und Bahnkilometer.</div>
  <div class="hint">Ein Klick auf ein Gleis zeigt Strecke, Bahn-km und Bahnseite (Bahnstrecken oder Bahnkilometer einschalten).</div>`;
$("side").appendChild(kaSeite);

const kaLeiste=document.createElement("nav");
kaLeiste.id="kaLeiste"; kaLeiste.className="mobbar";
kaLeiste.innerHTML='<button data-a="ort"><span>🔍</span>Ort</button><button data-a="karte"><span>🗂</span>Karte</button>';
document.body.appendChild(kaLeiste);
kaLeiste.onclick=e=>{
  const b=e.target.closest("button"); if(!b) return;
  if(b.dataset.a==="karte"){ closeSheet(); setLayerPanel(!$("layerPanel").classList.contains("open")); return; }
  const side=$("side"); if(side.dataset.open==="ort"){ closeSheet(); return; }
  setLayerPanel(false); $("sheetTitle").textContent="Ort finden"; side.classList.add("open"); side.dataset.open="ort";
  b.classList.add("sel"); setTimeout(()=>$("q").focus(),60);
};

modusAnmelden({id:"karten",
  start(){ sucheNach($("kaSuche")); if(!isMob()) setLayerPanel(true); },   // am PC ist die Kartenwahl gleich offen
  ende(){ closeSheet(); setLayerPanel(false); }
});
