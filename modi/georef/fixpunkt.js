"use strict";
/* Georeferenzierung: Drehen, Maßstab, Fixpunkt, Tastatur */
/* ======================= Drehen & Maßstab ======================= */
/* ======================= Fixpunkt ======================= */
let pin=null, pinMode=false, pinMarker=null;   // pin = Stelle im Plan (Bildpixel), wandert mit dem Plan
function pinLatLng(){ return pin&&src&&corners.length?unW(imgToWorldFn()(pin)):null; }
function pivotPx(startPx){ const ll=pinLatLng(); return ll?map.latLngToContainerPoint(ll):startPx.reduce((s,p)=>s.add(p),L.point(0,0)).divideBy(4); }
function updatePinUi(){
  $("pinBtn").innerHTML=pinMode?"Abbrechen":pin?sym("pin-off")+" Lösen":sym("pin")+" Fix";
  $("pinBtn").className=pinMode?"on":"sec"; updateMobBar();
}
function drawPin(){
  const ll=pinLatLng();
  if(!ll){ if(pinMarker){ map.removeLayer(pinMarker); pinMarker=null; } return; }
  if(!pinMarker){
    const z=TOUCH?1.4:1;
    pinMarker=L.marker(ll,{draggable:true,zIndexOffset:900,title:"Fixpunkt (verschiebbar)",icon:L.divIcon({className:"pinmark",iconSize:[26*z,26*z]})}).addTo(map);
    pinMarker.on("dragend",e=>{ pushHist(); const ip=worldToImgFn()(W(e.target.getLatLng())); pin=ip; redraw(); });
  } else if(!pinMarker.dragging||!pinMarker.dragging._draggable||!pinMarker.dragging._draggable._moving) pinMarker.setLatLng(ll);
}
function setPinMode(on){
  pinMode=on; if(on&&gcpMode) setGcpMode(false);
  document.body.classList.toggle("gcpmode",on||gcpMode);
  if(on) status("Tippe auf die Stelle im Plan, die schon gut liegt.","info"); else if($("status").className==="info") status("");
  updatePinUi(); planGrabbable();
}
$("pinBtn").onclick=()=>{
  if(!src){ status("Bitte zuerst einen Plan laden.","warn",3000); return; }
  if(pinMode) return setPinMode(false);
  if(pin){ pushHist(); pin=null; redraw(); updatePinUi(); status("Fixpunkt entfernt. Drehen und Größe gehen wieder von der Mitte aus.","info",4000); return; }
  setPinMode(true);
};
map.on("click",e=>{
  if(!pinMode||!src) return;
  const ip=worldToImgFn()(W(e.latlng));
  if(!(ip[0]>=0&&ip[1]>=0&&ip[0]<=src.w&&ip[1]<=src.h)){ status("Bitte auf den Plan tippen.","warn",3000); return; }
  pushHist(); pin=ip; setPinMode(false); redraw();
  status("Fixpunkt gesetzt. Drehen und Größe ändern gehen jetzt von hier aus.","ok",5000);
});

function rotateTo(target){
  if(!src||isNaN(target)) return;
  const delta=(target-rotationDeg())*Math.PI/180; if(Math.abs(delta)<1e-9) return;
  pushHist();
  const U=corners.map(utm); let cx=U.reduce((s,p)=>s+p[0],0)/4, cy=U.reduce((s,p)=>s+p[1],0)/4;
  const pl=pinLatLng(); if(pl){ [cx,cy]=utm(pl); }
  const c=Math.cos(delta), s=Math.sin(delta);
  corners=U.map(([e,n])=>{ const dx=e-cx, dy=n-cy; return unUtm([cx+dx*c+dy*s, cy-dx*s+dy*c]); });
  redraw();
}
$("rot").addEventListener("change",()=>rotateTo(parseFloat(String($("rot").value).replace(",","."))));
$("northBtn").onclick=()=>{ rotateTo(0); status("Plan nach Gitternord ausgerichtet.","ok",3000); };
$("scaleBtn").onclick=()=>{
  if(!src){ status("Bitte zuerst einen Plan laden.","warn",4000); return; }
  const sc=+$("scale").value, dpi=+$("dpi").value;
  if(!(sc>0&&dpi>0)){ status("Bitte Maßstab (z. B. 1000) und DPI eintragen.","warn",5000); return; }
  pushHist();
  const pBefore=pinLatLng(), ps=0.0254/dpi*sc, U=corners.map(utm);
  const cx=U.reduce((s,p)=>s+p[0],0)/4, cy=U.reduce((s,p)=>s+p[1],0)/4;
  const a=Math.atan2(U[1][1]-U[0][1],U[1][0]-U[0][0]), c=Math.cos(a), s=Math.sin(a);
  const hw=src.w*ps/2, hh=src.h*ps/2;
  corners=[[-hw,hh],[hw,hh],[hw,-hh],[-hw,-hh]].map(([x,y])=>unUtm([cx+x*c-y*s, cy+x*s+y*c]));
  if(pBefore){ const a2=utm(pBefore), b2=utm(pinLatLng()), dE=a2[0]-b2[0], dN=a2[1]-b2[1];
    corners=corners.map(ll=>{ const u=utm(ll); return unUtm([u[0]+dE,u[1]+dN]); }); }
  redraw(); status(`Größe gesetzt: ${(src.w*ps).toFixed(0)} × ${(src.h*ps).toFixed(0)} m. Jetzt nur noch verschieben.`,"ok",6000);
};

/* ======================= Tastatur ======================= */
let lastKeyHist=0;
document.addEventListener("keydown",e=>{
  if(modusAktiv!=="georef") return;
  const el=e.target, t=el.tagName;
  const typing=t==="TEXTAREA"||(t==="INPUT"&&/^(text|number|search|email|url|tel|password)$/i.test(el.type||"text"));
  if(typing) return;
  // Regler, Häkchen, Auswahl und Knöpfe behalten nach dem Klick den Fokus und schlucken sonst die Leertaste
  if(e.key===" "&&el!==document.body&&el.blur){ e.preventDefault(); el.blur(); }
  else if(t==="SELECT"||t==="INPUT") return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){ e.preventDefault(); undo(); return; }
  if(!src) return;
  if(e.key===" "){ e.preventDefault(); planVisible=!planVisible; redraw(); return; }
  if(e.key==="Escape"&&gcpMode){ if(pending){ pending=null; redraw(); status("Punkt abgebrochen.","info",2500); } else setGcpMode(false); return; }
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(d){ e.preventDefault();
    const now=Date.now(); if(now-lastKeyHist>800) pushHist(); lastKeyHist=now;
    const step=e.shiftKey?10:1;
    corners=corners.map(c=>{ const p=map.latLngToContainerPoint(c); return map.containerPointToLatLng(L.point(p.x+d[0]*step,p.y+d[1]*step)); });
    redraw();
  }
});
