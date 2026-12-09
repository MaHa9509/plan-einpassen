"use strict";
/* Karte, Zoom (Mausrad, Ein-Finger-Zoom) und Straßen-Ebene */
/* ======================= Karte & Ebenen ======================= */
/* Kacheln für alle Ebenen: während eines Zooms keine Zwischenstufen laden (die vorhandenen Kacheln werden vergrößert),
   mehr Rand vorhalten (Verschieben ohne Lücken); WMS-Dienste mit 512-px-Kacheln (ein Viertel der Anfragen an die Landesserver) */
L.GridLayer.mergeOptions({updateWhenZooming:false,keepBuffer:4});
L.TileLayer.WMS.mergeOptions({tileSize:512});
const map=L.map("map",{zoomAnimation:false,scrollWheelZoom:false,zoomSnap:1,maxZoom:22}).setView([51.16,10.45],6);
L.control.scale({imperial:false,position:"bottomright"}).addTo(map);
let klickWerkzeug="";   // Werkzeug, das Klicks in die Karte für sich nimmt (z. B. Messen im Modus Karten); Gleis-Info und Schutzgebiets-Abfrage ruhen dann
/* Quellenangaben: am Handy zu einem ©-Knopf zugeklappt (css/handy.css), Tipp öffnet, Tipp neben einen Link oder Kartenbewegung schließt */
{ const ac=map.attributionControl.getContainer(); ac.classList.add("zu");
  ac.addEventListener("click",e=>{ if(!matchMedia("(max-width:820px)").matches) return; if(ac.classList.contains("zu")){ ac.classList.remove("zu"); e.preventDefault(); } else if(!e.target.closest("a")) ac.classList.add("zu"); });
  map.on("movestart",()=>ac.classList.add("zu")); }
/* Mausrad: Bewegung sammeln, je volle Raststufe genau eine Zoomstufe,
   höchstens alle 200 ms. Funktioniert mit Rastrad, Freilaufrad und Touchpad. */
/* Mausrad, gestenbasiert:
   - Beginn einer Scroll-Geste (nach 250 ms Ruhe) = sofort genau 1 Zoomstufe.
   - Der Nachlauf von "sanftem Scrollen" (z. B. Logitech MX Master) zählt nicht.
   - Wer kräftig weiterdreht, bekommt höchstens alle 350 ms eine weitere Stufe. */
let wheelAcc=0, lastWheelEvt=0, lastZoomStep=0, wheelDir=0;
document.addEventListener("wheel",e=>{
  if(!map.getContainer().contains(e.target)) return;
  if(e.target.closest&&e.target.closest(".leaflet-control")) return;
  e.preventDefault(); e.stopPropagation();
  if(e.deltaY===0) return;
  const now=performance.now();
  const d=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?800:1);
  const dir=d<0?1:-1;
  const newGesture=now-lastWheelEvt>250||dir!==wheelDir;
  lastWheelEvt=now;
  if(newGesture){ wheelDir=dir; wheelAcc=0; }
  else { wheelAcc+=Math.min(Math.abs(d),120); if(wheelAcc<240||now-lastZoomStep<350) return; }
  wheelAcc=0; lastZoomStep=now;
  const z=Math.max(map.getMinZoom(),Math.min(map.getMaxZoom(),Math.round(map.getZoom())+dir));
  if(z!==map.getZoom()) map.setZoomAround(map.mouseEventToContainerPoint(e),z);
},{passive:false,capture:true});

/* Ein-Finger-Zoom wie bei Google Maps:
   Doppeltipp und Finger liegen lassen, dann nach unten wischen = hinein, nach oben = heraus.
   Doppeltipp ohne Wischen = eine Stufe hinein.
   Während des Wischens wie beim Zwei-Finger-Zoom von Leaflet nur vergrößern (map._move mit pinch), geladen wird beim Loslassen. */
(function(){
  const el=map.getContainer();
  let lastTap={t:0,x:0,y:0}, g=null, tapStart=null;
  if(TOUCH) map.doubleClickZoom.disable();
  const busy=t=>gcpMode||pinMode||(t&&t.closest&&t.closest(".leaflet-marker-icon,.leaflet-control"));
  el.addEventListener("touchstart",e=>{
    if(e.touches.length!==1){ tapStart=null; return; }
    const t=e.touches[0], now=performance.now();
    tapStart={t:now,x:t.clientX,y:t.clientY};
    if(busy(e.target)) return;
    if(now-lastTap.t<300&&Math.hypot(t.clientX-lastTap.x,t.clientY-lastTap.y)<40){
      e.preventDefault(); e.stopPropagation();
      const r=el.getBoundingClientRect();
      g={y:t.clientY,z:map.getZoom(),pt:L.point(t.clientX-r.left,t.clientY-r.top),moved:false};
      map.dragging.disable(); map.options.zoomSnap=0;
    }
  },{passive:false,capture:true});
  el.addEventListener("touchmove",e=>{
    if(!g) return;
    e.preventDefault(); e.stopPropagation();
    const dy=e.touches[0].clientY-g.y;
    if(Math.abs(dy)>6) g.moved=true;
    if(!g.moved) return;
    const z=Math.max(map.getMinZoom(),Math.min(map.getMaxZoom(),g.z+dy/90));
    if(!g.start){ g.start=true; map._moveStart(true,false); }
    const s=map.getZoomScale(z), half=map.getSize().divideBy(2);   // Mitte so verschieben, dass der Punkt unter dem Finger bleibt (wie setZoomAround)
    map._move(map.containerPointToLatLng(half.add(g.pt.subtract(half).multiplyBy(1-1/s))),z,{pinch:true,round:false});
  },{passive:false,capture:true});
  el.addEventListener("touchend",e=>{
    if(g){
      e.preventDefault(); e.stopPropagation();
      map.options.zoomSnap=1;
      const z=g.moved?Math.round(map.getZoom()):Math.min(map.getMaxZoom(),Math.round(g.z)+1);
      map.setZoomAround(g.pt,z,{animate:false});
      map.dragging.enable(); g=null; lastTap.t=0; return;
    }
    // kurzer, ruhiger Tipp merken
    const t=e.changedTouches[0];
    if(tapStart&&performance.now()-tapStart.t<250&&Math.hypot(t.clientX-tapStart.x,t.clientY-tapStart.y)<12)
      lastTap={t:performance.now(),x:t.clientX,y:t.clientY};
    else lastTap.t=0;
  },{passive:false,capture:true});
  el.addEventListener("touchcancel",()=>{ if(g){ map.options.zoomSnap=1; map.setZoom(Math.round(map.getZoom())); map.dragging.enable(); g=null; } },{capture:true});
})();

const FIXED={
  esri:{name:"Luftbild Esri",tpl:"https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",nz:19,attribution:"Luftbild © Esri, Maxar, Earthstar Geographics"},
  basemap:{name:"basemap.de",tpl:"https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_farbe/default/GLOBAL_WEBMERCATOR/{z}/{y}/{x}.png",nz:18,attribution:"© basemap.de / BKG, CC BY 4.0"},
  basemapgrau:{name:"basemap.de grau",tpl:"https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_grau/default/GLOBAL_WEBMERCATOR/{z}/{y}/{x}.png",nz:18,attribution:"© basemap.de / BKG, CC BY 4.0"},
  osm:{name:"OpenStreetMap",tpl:"https://tile.openstreetmap.org/{z}/{x}/{y}.png",nz:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-Mitwirkende'},
  topplus:{name:"TopPlus",tpl:"https://sgx.geodatenzentrum.de/wmts_topplus_open/tile/1.0.0/web/default/WEBMERCATOR/{z}/{y}/{x}.png",nz:18,attribution:"© BKG, dl-de/by-2-0"},
  topplusgrau:{name:"TopPlus grau",tpl:"https://sgx.geodatenzentrum.de/wmts_topplus_open/tile/1.0.0/web_grau/default/WEBMERCATOR/{z}/{y}/{x}.png",nz:18,attribution:"© BKG, dl-de/by-2-0"}
};
const fixedLayers={}; for(const k in FIXED) fixedLayers[k]=L.tileLayer(FIXED[k].tpl,{maxZoom:22,maxNativeZoom:FIXED[k].nz,attribution:FIXED[k].attribution});
let land="", amtlich=null, alkisLayer=null, currentBase="esri", basePref="";
try{ basePref=localStorage.getItem("pe_base")||""; }catch(e){}
(fixedLayers[basePref]||fixedLayers.esri).addTo(map); if(fixedLayers[basePref]) currentBase=basePref;

/* Straßen und Ortsnamen (Esri-Referenzkarten, transparent), über jeder Grundkarte und über dem Plan */
map.createPane("roads").style.zIndex=440; map.getPane("roads").style.pointerEvents="none";
const roadLayer=L.layerGroup([
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",{pane:"roads",maxZoom:22,maxNativeZoom:19,attribution:"Straßen © Esri, HERE, Garmin, OpenStreetMap-Mitwirkende"}),
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",{pane:"roads",maxZoom:22,maxNativeZoom:19})]);
$("roadChk").onchange=e=>{ if(e.target.checked) roadLayer.addTo(map); else map.removeLayer(roadLayer);
  try{ localStorage.setItem("pe_roads",e.target.checked?"1":""); }catch(x){} e.target.blur(); };
try{ if(localStorage.getItem("pe_roads")){ $("roadChk").checked=true; roadLayer.addTo(map); } }catch(e){}

function wms(cfg,attr,transparent){
  return L.tileLayer.wms(cfg.url,{layers:cfg.layers,format:cfg.format||"image/png",transparent:!!transparent,version:cfg.version||"1.1.1",
    styles:cfg.styles||"",maxZoom:22,maxNativeZoom:20,attribution:attr});
}
/* Farbe aus css/farben.css für Leaflet-Linien und Bilder (Canvas), z. B. farbe("marke-plan") */
const farbe=n=>getComputedStyle(document.documentElement).getPropertyValue("--"+n).trim();
const boxOf=k=>{ const b=(GRENZEN&&GRENZEN[k]&&GRENZEN[k].bbox)||LAENDER_BOX[k]; return L.latLngBounds([b[0]-.01,b[1]-.01],[b[2]+.01,b[3]+.01]); };
