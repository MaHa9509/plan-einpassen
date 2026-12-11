"use strict";
/* Wetter im Feld „Karte“: Unwetterwarnungen und Niederschlagsradar des DWD (WMS maps.dwd.de, frei nach § 4 DWD-Gesetz).
   Zwei Schalter unter der Überschrift „Wetter (DWD)“ vor „Kataster“; eingeschaltete Ebenen laden alle 5 Minuten neu.
   Ebenennamen prüft die Action „Kartendienste prüfen“ (dienste/neu.js, Abschnitt „Neue Daten“). */
const DWD_WMS="https://maps.dwd.de/geoserver/dwd/wms";
map.createPane("wetter").style.zIndex=445; map.getPane("wetter").style.pointerEvents="none";   // über Schutzgebieten und Straßen, unter Bahn
const WETTER={
  warnung:{name:"Unwetterwarnungen (DWD)",hinweis:"Gelb Wetterwarnung, orange markant, rot Unwetter, violett extremes Unwetter",layers:"dwd:Warnungen_Gemeinden",opacity:.6},
  radar:{name:"Niederschlagsradar (DWD)",hinweis:"Aktueller Niederschlag, lädt alle 5 Minuten neu",layers:"dwd:Niederschlagsradar",opacity:.7}
};
$("lpKataster").insertAdjacentHTML("beforebegin",'<div class="lpSec wetterRow">Wetter (DWD)</div>');
for(const [id,w] of Object.entries(WETTER)){
  w.layer=L.tileLayer.wms(DWD_WMS,{layers:w.layers,format:"image/png",transparent:true,version:"1.3.0",pane:"wetter",opacity:w.opacity,
    maxZoom:22,attribution:"Wetter © Deutscher Wetterdienst (DWD)"});
  const zeile=document.createElement("label"); zeile.className="chk wetterRow";
  zeile.innerHTML=`<input type="checkbox" id="wetter_${id}"><span>${w.name}<br><span class="hint">${w.hinweis}</span></span>`;
  $("lpKataster").before(zeile);
  $("wetter_"+id).onchange=e=>{ KARTEN_EBENEN.wetter.zeigen(ebeneErlaubt("wetter")); e.target.blur(); };
}
KARTEN_EBENEN.wetter={an:()=>Object.keys(WETTER).some(id=>$("wetter_"+id).checked),
  zeigen(on){ for(const id in WETTER){ const l=WETTER[id].layer; if(on&&$("wetter_"+id).checked) l.addTo(map); else map.removeLayer(l); } }};
setInterval(()=>{ for(const id in WETTER) if(map.hasLayer(WETTER[id].layer)) WETTER[id].layer.setParams({zeit:Math.floor(Date.now()/300000)}); },300000);
