"use strict";
/* Georeferenzierung: Rechenkoordinaten, Plan-Zustand, Rückgängig, Anfasser */
const WZ=20; // "Welt-Pixel" auf Zoomstufe 20 als ebene Rechenkoordinaten
function W(ll){ const p=map.project(ll,WZ); return [p.x,p.y]; }
function unW(p){ return map.unproject(L.point(p[0],p[1]),WZ); }
function utm(ll){ return proj4("EPSG:4326","EPSG:"+$("epsg").value,[ll.lng,ll.lat]); }
function unUtm(p){ const r=proj4("EPSG:"+$("epsg").value,"EPSG:4326",p); return L.latLng(r[1],r[0]); }

/* ======================= Plan-Zustand ======================= */
let src=null;            // {canvas,w,h,name,dpi}
let corners=[];          // LatLng: oben-links, oben-rechts, unten-rechts, unten-links
let gcps=[];             // [{img:[x,y], ll:[lat,lng]}]
let pending=null;        // Bildpunkt wartet auf Kartenpunkt
let gcpMode=false, planVisible=true;
let cornerMarkers=[], mover=null, moverDragging=false;
const gcpLayer=L.layerGroup().addTo(map);

function srcPts(){ return [[0,0],[src.w,0],[src.w,src.h],[0,src.h]]; }
function centroid(){ let a=0,b=0; corners.forEach(c=>{a+=c.lat;b+=c.lng;}); return L.latLng(a/4,b/4); }
function imgToWorldFn(){ // aktuelle Lage: Bildpixel -> Weltpixel
  const Wc=corners.map(W), o=Wc[0], H=homography(srcPts(),Wc.map(p=>[p[0]-o[0],p[1]-o[1]]));
  return q=>{ const r=applyH(H,q[0],q[1]); return [r[0]+o[0],r[1]+o[1]]; };
}
function worldToImgFn(){
  const Wc=corners.map(W), o=Wc[0], H=homography(Wc.map(p=>[p[0]-o[0],p[1]-o[1]]),srcPts());
  return p=>applyH(H,p[0]-o[0],p[1]-o[1]);
}

const img=document.createElement("img"); img.className="planImg"; img.style.display="none";
map.getPane("overlayPane").appendChild(img);
let planDrag=null;
function planGrabbable(){ img.style.pointerEvents=(!gcpMode&&!pinMode&&planVisible)?"auto":"none"; img.style.cursor="move"; }
img.addEventListener("mousedown",e=>e.stopPropagation());
img.addEventListener("pointerdown",e=>{
  if(gcpMode||e.button!==0||e.pointerType!=="mouse") return; e.preventDefault(); e.stopPropagation();
  pushHist(); planDrag={x:e.clientX,y:e.clientY,start:cpts()};
  img.setPointerCapture(e.pointerId); map.dragging.disable();
});
img.addEventListener("pointermove",e=>{ if(!planDrag) return;
  const d=L.point(e.clientX-planDrag.x,e.clientY-planDrag.y);
  corners=planDrag.start.map(p=>map.containerPointToLatLng(p.add(d))); scheduleRedraw(); });
const endPlanDrag=e=>{ if(!planDrag) return;
  const still=e&&e.type==="pointerup"&&Math.hypot(e.clientX-planDrag.x,e.clientY-planDrag.y)<4;
  planDrag=null; map.dragging.enable();
  if(still){ if(hist.length&&hist[hist.length-1]===snap()) hist.pop(); if(giActive()) giClick(map.mouseEventToLatLng(e)); }
  redraw(); };
img.addEventListener("pointerup",endPlanDrag); img.addEventListener("pointercancel",endPlanDrag);
$("opacity").oninput=e=>{ img.style.opacity=e.target.value; if(warpOverlay) warpOverlay.setOpacity(+e.target.value); };
img.style.opacity=$("opacity").value;

function placePlan(m,el){
  if(!src||!corners.length){ el.style.display="none"; return false; }
  const pts=corners.map(ll=>{const p=m.latLngToLayerPoint(ll); return [p.x,p.y];});
  if(!isConvex(pts)){ el.style.display="none"; return false; }
  const H=homography(srcPts(),pts);
  el.style.transform=`matrix3d(${H[0]},${H[3]},0,${H[6]},${H[1]},${H[4]},0,${H[7]},0,0,1,0,${H[2]},${H[5]},0,${H[8]})`;
  el.style.display=""; return true;
}

function rotationDeg(){ const a=utm(corners[0]), b=utm(corners[1]); return -Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI; }

function redraw(){
  if(!src) return;
  const ok=placePlan(map,img);
  img.style.visibility=planVisible?"visible":"hidden";
  planGrabbable(); updateMobBar();
  cornerMarkers.forEach((m,i)=>{ if(i!==dragIdx) m.setLatLng(corners[i]); });
  if(mover&&!moverDragging) mover.setLatLng(centroid());
  if(rotHandle&&!rotating) rotHandle.setLatLng(rotHandlePos());
  ["exportBtn","kmzBtn"].forEach(id=>$(id).disabled=!ok);
  $("projBtn").disabled=false;
  if(!ok) status("Die Ecken überkreuzen sich. Bitte eine Ecke zurückziehen oder Strg+Z drücken.","warn");
  else if($("status").className==="err"&&$("status").textContent.startsWith("Die Ecken")) status("");
  if(document.activeElement!==$("rot")) $("rot").value=(Math.round(rotationDeg()*10)/10).toFixed(1);
  if(ok&&warpOn()){ img.style.display="none"; scheduleWarpPreview(); } else hideWarpPreview();
  drawGcps(ok); drawPin(); scheduleAutosave(); updateSums();
  saveLayer.clearLayers(); $("saveCropBtn").disabled=!ok;
  if(ok&&saveRect){ const f=planFwd(); L.polygon(outline(saveR(),12).map(p=>unW(f(p))),{color:farbe("marke-karte"),weight:2,dashArray:"8 6",fill:false,interactive:false}).addTo(saveLayer); }
}
map.on("zoom zoomend viewreset moveend",redraw);   // auch während Zwei-Finger-Zoom mitzeichnen

/* ======================= Rückgängig ======================= */
let hist=[];
function snap(){ return JSON.stringify({c:corners.map(c=>[c.lat,c.lng]),g:gcps,p:pin}); }
function pushHist(){ if(!src) return; const s=snap(); if(hist[hist.length-1]!==s){ hist.push(s); if(hist.length>200) hist.shift(); } }
function undo(){
  if(!hist.length){ status("Nichts mehr zum Rückgängigmachen.","info",3000); return; }
  const s=JSON.parse(hist.pop()); corners=s.c.map(a=>L.latLng(a[0],a[1])); gcps=s.g; pin=s.p||null; pending=null; updatePinUi();
  redraw(); renderGcpList();
}
$("undoBtn").onclick=undo;

/* ======================= Anfasser ======================= */
let dragIdx=-1, rotating=false, rotHandle=null, rafId=0;
function scheduleRedraw(){ if(!rafId) rafId=requestAnimationFrame(()=>{ rafId=0; redraw(); }); }
function cpts(){ return corners.map(c=>map.latLngToContainerPoint(c)); }
function rotHandlePos(){
  const P=cpts(), C=P.reduce((s,p)=>s.add(p),L.point(0,0)).divideBy(4);
  const T=P[0].add(P[1]).divideBy(2), v=T.subtract(C), len=Math.hypot(v.x,v.y)||1;
  return map.containerPointToLatLng(T.add(v.multiplyBy(38/len)));
}
function buildHandles(){
  cornerMarkers.forEach(m=>map.removeLayer(m)); if(mover) map.removeLayer(mover); if(rotHandle) map.removeLayer(rotHandle);
  const z=TOUCH?1.4:1, hIcon=L.divIcon({className:"handle",iconSize:[22*z,22*z]}), mIcon=L.divIcon({className:"mover",iconSize:[24*z,24*z]}),
        rIcon=L.divIcon({className:"rothandle",iconSize:[28*z,28*z],html:"↻"});
  let startPx=null, startPivot=null;
  // Ecken: mit "Form beibehalten" nur vergrößern/verkleinern (Gegenecke bleibt fest), sonst frei
  cornerMarkers=corners.map((ll,i)=>{
    const m=L.marker(ll,{draggable:true,icon:hIcon,zIndexOffset:1000,title:"Ziehen = größer/kleiner"});
    m.on("dragstart",()=>{ pushHist(); dragIdx=i; startPx=cpts(); startPivot=pivotPx(startPx); });
    m.on("drag",e=>{
      const cp=map.latLngToContainerPoint(e.target.getLatLng());
      if($("keepShape").checked){
        const oe=e.originalEvent, altFix=oe&&oe.altKey;   // Alt: Gegenecke fest, sonst um die Mitte
        const O=altFix?startPx[(i+2)%4]:startPivot;
        const a=startPx[i].subtract(O), b=cp.subtract(O), d=a.x*a.x+a.y*a.y;
        if(d<1) return;
        const k=Math.max(0.05,(b.x*a.x+b.y*a.y)/d);
        corners=startPx.map(p=>map.containerPointToLatLng(O.add(p.subtract(O).multiplyBy(k))));
      } else corners[i]=e.target.getLatLng();
      scheduleRedraw();
    });
    m.on("dragend",()=>{ dragIdx=-1; redraw(); });
    return m.addTo(map);
  });
  // Mittelpunkt: verschieben
  let start=null,startC=null;
  mover=L.marker(centroid(),{draggable:true,icon:mIcon,zIndexOffset:1001,title:"Ziehen = verschieben"});
  mover.on("dragstart",e=>{ pushHist(); moverDragging=true; start=map.latLngToContainerPoint(e.target.getLatLng()); startC=cpts(); });
  mover.on("drag",e=>{ const d=map.latLngToContainerPoint(e.target.getLatLng()).subtract(start);
    corners=startC.map(p=>map.containerPointToLatLng(p.add(d))); scheduleRedraw(); });
  mover.on("dragend",()=>{ moverDragging=false; redraw(); });
  mover.addTo(map);
  // Drehgriff über der Oberkante: nur drehen. Mit Umschalt in 5°-Schritten.
  let C=null,a0=0;
  rotHandle=L.marker(rotHandlePos(),{draggable:true,icon:rIcon,zIndexOffset:1002,title:"Ziehen = drehen (Umschalt: 5°-Schritte)"});
  rotHandle.on("dragstart",e=>{ pushHist(); rotating=true; startPx=cpts();
    C=pivotPx(startPx);
    const p=map.latLngToContainerPoint(e.target.getLatLng()); a0=Math.atan2(p.y-C.y,p.x-C.x); });
  rotHandle.on("drag",e=>{
    const p=map.latLngToContainerPoint(e.target.getLatLng());
    let a=Math.atan2(p.y-C.y,p.x-C.x)-a0;
    const oe=e.originalEvent; if(oe&&oe.shiftKey){ const st=5*Math.PI/180; a=Math.round(a/st)*st; }
    const c=Math.cos(a), s=Math.sin(a);
    corners=startPx.map(q=>{ const dx=q.x-C.x, dy=q.y-C.y; return map.containerPointToLatLng(L.point(C.x+dx*c-dy*s,C.y+dx*s+dy*c)); });
    scheduleRedraw();
  });
  rotHandle.on("dragend",()=>{ rotating=false; redraw(); });
  rotHandle.addTo(map);
}

function showLoupe(){} function hideLoupe(){}
