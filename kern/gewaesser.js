"use strict";
/* Gewässer im Feld „Karte“ (Überschrift „Gewässer“ nach „Verkehr“): Gewässernetz der BfG (INSPIRE Hydrografie, bundesweit,
   Gewässer der WRRL-Berichterstattung, kleine Gräben fehlen) mit den Namen der Bundeswasserstraßen (WSV), und als eigener
   Schalter die Gewässerkilometer: Kilometermarken der Bundeswasserstraßen (WSV) und die Gewässerstationierung Hamburgs.
   Ebenennamen prüft die Action „Kartendienste prüfen“ (dienste/neu.js, Abschnitt „Neue Daten“). */
map.createPane("gewaesser").style.zIndex=442; map.getPane("gewaesser").style.pointerEvents="none";   // über Straßen, unter Wetter und Bahn
const GEW_WSV="https://via.bund.de/wsv/bwastr/wms";
const gewWms=(url,layers,attribution,minZoom)=>L.tileLayer.wms(url,{layers,format:"image/png",transparent:true,version:"1.3.0",
  pane:"gewaesser",maxZoom:22,minZoom:minZoom||0,attribution});
const GEWAESSER={
  netz:{name:"Flüsse, Bäche und Seen",hinweis:"BfG, bundesweit, ohne kleine Gräben; Namen der Bundeswasserstraßen",
    layer:L.layerGroup([
      gewWms("https://geoportal.bafg.de/arcgis1/services/INSPIRE/HY/MapServer/WMSServer","HY.PhysicalWaters.Waterbodies.Watercourse,HY.PhysicalWaters.Waterbodies.StandingWater","Gewässer © BfG"),
      gewWms(GEW_WSV,"Gewaessernamen","Bundeswasserstraßen © WSV")])},
  km:{name:"Gewässerkilometer",hinweis:"Ab Zoomstufe 11: Bundeswasserstraßen (WSV), Hamburg in Flussmetern",
    layer:L.layerGroup([
      gewWms(GEW_WSV,"Kilometermarken","Bundeswasserstraßen © WSV",11),
      gewWms("https://geodienste.hamburg.de/wms_hwrm_3_zyklus","stationierung_3hwrm_2025","Gewässerstationierung © FHH",11)])}
};
const gewVor=document.querySelector(".lpSec.wetterRow")||$("lpKataster");   // nach „Verkehr“, vor „Wetter“
gewVor.insertAdjacentHTML("beforebegin",'<div class="lpSec gewRow">Gewässer</div>');
for(const [id,g] of Object.entries(GEWAESSER)){
  const zeile=document.createElement("label"); zeile.className="chk gewRow";
  zeile.innerHTML=`<input type="checkbox" id="gew_${id}"><span>${g.name}<br><span class="hint">${g.hinweis}</span></span>`;
  gewVor.before(zeile);
  $("gew_"+id).onchange=e=>{ KARTEN_EBENEN.gewaesser.zeigen(ebeneErlaubt("gewaesser")); e.target.blur(); };
}
KARTEN_EBENEN.gewaesser={an:()=>Object.keys(GEWAESSER).some(id=>$("gew_"+id).checked),
  zeigen(on){ for(const id in GEWAESSER){ const l=GEWAESSER[id].layer; if(on&&$("gew_"+id).checked) l.addTo(map); else map.removeLayer(l); } }};
