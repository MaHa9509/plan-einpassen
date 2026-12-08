"use strict";
/* Ebenen-Feld „🗂 Karte“: Vorschaubilder der Grundkarten, OpenRailwayMap */
/* Vorschaubild je Grundkarte: Kachel an der Kartenmitte */
function thumbUrl(k){
  const z=Math.max(11,Math.min(16,Math.round(map.getZoom()))), c=map.getCenter(), n=2**z;
  const x=Math.floor((c.lng+180)/360*n), lr=c.lat*Math.PI/180, y=Math.floor((1-Math.log(Math.tan(lr)+1/Math.cos(lr))/Math.PI)/2*n);
  if(k==="amtlich"){ let lk=land;
    if(alleLaender){ lk=landAt(c)||Object.keys(LAENDER_BOX).find(x=>boxOf(x).contains(c))||land; }
    const d=LAENDER[lk]&&LAENDER[lk].dop; if(!d) return "";
    const R=20037508.342789244, sz=2*R/n, x0=-R+x*sz, y1=R-y*sz, v=d.version||"1.1.1";
    return d.url+(d.url.includes("?")?"&":"?")+`SERVICE=WMS&REQUEST=GetMap&VERSION=${v}&LAYERS=${encodeURIComponent(d.layers)}&STYLES=${encodeURIComponent(d.styles||"")}&FORMAT=${encodeURIComponent(d.format||"image/png")}&TRANSPARENT=false&WIDTH=256&HEIGHT=256&${v==="1.3.0"?"CRS":"SRS"}=EPSG:3857&BBOX=${x0},${y1-sz},${x0+sz},${y1}`; }
  return FIXED[k].tpl.replace("{z}",z).replace("{x}",x).replace("{y}",y);
}
let thumbKey="";
function fillLayerUi(){
  const open=$("layerPanel").classList.contains("open");
  const key=open?[land,Math.round(map.getZoom()),map.getCenter().lat.toFixed(2),map.getCenter().lng.toFixed(2)].join("|"):thumbKey;
  const grid=$("baseGrid");
  if(key!==thumbKey||!grid.children.length){ thumbKey=key;
    grid.innerHTML=baseEntries().filter(([k])=>grundErlaubt(k)).map(([k,n,l])=>`<button class="baseOpt" data-k="${k}" ${l?"":"disabled"} title="${n}"><img alt="" loading="lazy" src="${open&&l?thumbUrl(k):""}">${n}</button>`).join("");
    grid.querySelectorAll(".baseOpt").forEach(b=>b.onclick=()=>setBase(b.dataset.k));
  }
  grid.querySelectorAll(".baseOpt").forEach(b=>b.classList.toggle("sel",b.dataset.k===currentBase));
  $("amtlichHint").style.display=amtlich?"none":"";
  $("alkisRow").style.display=alkisLayer?"":"none"; $("alkisNone").style.display=alkisLayer?"none":"";
  $("alleChk").checked=alleLaender;
  $("alkisRow").querySelector("span").textContent=alleLaender?"Flurstücke (ALKIS, wo das Land sie frei anbietet)":"Flurstücke (ALKIS)";
  $("alkisChk").checked=!!(alkisLayer&&map.hasLayer(alkisLayer));
}
function setLayerPanel(on){ $("layerPanel").classList.toggle("open",on); $("layerBtn").classList.toggle("open",on); if(on){ if(isMob()) closeSheet(); fillLayerUi(); } }
$("layerBtn").onclick=e=>{ e.stopPropagation(); setLayerPanel(!$("layerPanel").classList.contains("open")); e.currentTarget.blur(); };
$("layerClose").onclick=()=>setLayerPanel(false);
$("alleChk").onchange=e=>{ alleLaender=e.target.checked; try{ localStorage.setItem("pe_alle",alleLaender?"1":"0"); }catch(x){}
  const wasAmt=currentBase==="amtlich"; rebuildLayers(true); if(wasAmt&&amtlich) setBase("amtlich",false); else if(wasAmt) setBase("esri",false);
  thumbKey=""; fillLayerUi(); updateAmtAttr(); e.target.blur(); };
L.DomEvent.disableClickPropagation($("layerPanel")); L.DomEvent.disableScrollPropagation($("layerPanel"));
L.DomEvent.disableClickPropagation($("layerBtn"));
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&$("layerPanel").classList.contains("open")) setLayerPanel(false); });
map.on("moveend",()=>{ if($("layerPanel").classList.contains("open")) fillLayerUi(); });
/* OpenRailwayMap: eigene Ebene über dem Plan, damit Gleise beim Einpassen sichtbar bleiben */
map.createPane("rail").style.zIndex=450; map.getPane("rail").style.pointerEvents="none";
let railLayer=null, railNative=19;   // höchste Zoomstufe, die der Kachelserver liefert (wird bei Fehlern gesenkt)
function setRail(){
  const on=$("railChk").checked, st=$("railStyle").value;
  $("railStyle").style.display=on?"":"none";
  $("railBtn").className=on?"":"sec";
  if(railLayer){ map.removeLayer(railLayer); railLayer=null; }
  if(on){
    railLayer=L.tileLayer("https://tiles.openrailwaymap.org/"+st+"/{z}/{x}/{y}.png",{pane:"rail",maxZoom:22,maxNativeZoom:railNative,
      attribution:'Bahn: <a href="https://www.openrailwaymap.org/">OpenRailwayMap</a> (CC-BY-SA 2.0), Daten © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'});
    const errZ={}, okZ={};
    railLayer.on("tileload",e=>{ okZ[e.coords.z]=(okZ[e.coords.z]||0)+1; });
    railLayer.on("tileerror",e=>{ const z=e.coords.z; errZ[z]=(errZ[z]||0)+1;
      // Liefert der Server auf einer hohen Stufe nichts, die Stufe darunter vergrößern statt die Ebene verschwinden zu lassen
      if(z>12&&z<=railLayer.options.maxNativeZoom&&errZ[z]>=3&&!okZ[z]){
        railNative=z-1; railLayer.options.maxNativeZoom=railNative; railLayer.redraw(); } });
    railLayer.addTo(map);
  }
  try{ localStorage.setItem("pe_rail",on?st:""); }catch(e){}
}
$("railChk").onchange=e=>{ setRail(); e.target.blur(); };
$("railBtn").onclick=e=>{ e.currentTarget.blur(); $("railChk").checked=!$("railChk").checked; setRail();
  if($("railChk").checked) status(map.getZoom()<8?"Bahnstrecken eingeblendet. Zum Ort hineinzoomen, dann werden sie sichtbar.":"Bahnstrecken eingeblendet (OpenRailwayMap).","info",4000); };
$("railStyle").onchange=e=>{ setRail(); e.target.blur(); };
try{ const r=localStorage.getItem("pe_rail"); if(r){ $("railChk").checked=true; $("railStyle").value=r; setRail(); } }catch(e){}
