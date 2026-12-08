"use strict";
/* Lärmmessung: Punkte (A Baumaschine, I Immissionsort, M Messort) und Entfernungslinien in der Karte, Punkte setzen */
map.createPane("laermLinien").style.zIndex=610;
map.createPane("laermPunkte").style.zIndex=620;
const lmLayer=L.layerGroup();
const LM_NAMEN={A:"Baumaschine",I:"Immissionsort",M:"Messort"};
let lmSetzen=null;   // Punkttyp, der gerade gesetzt wird

const lmById=id=>LS.pts.find(p=>p.id===id);
const lmVon=t=>LS.pts.filter(p=>p.type===t);
const lmEsc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const lmFmt=(x,d=1)=>x==null||isNaN(x)?"–":x.toLocaleString("de-DE",{minimumFractionDigits:d,maximumFractionDigits:d});
function lmErgebnisse(){ return laermErgebnisse(LS,lmDist); }

/* Zu zeichnende Verbindungen [Maschine, Ziel]: Maschine–Messort und Maschine–Immissionsort */
function lmLinks(){
  const v=[];
  lmVon("A").forEach(a=>{ const m=lmById(a.mp); if(m) v.push([a,m]); });
  lmErgebnisse().forEach(r=>{
    if(LS.lines==="max"&&r.parts.length>1){ const t=r.top?r.top.a:laermNaechster(LS.pts,r.i,"A",lmDist); if(t) v.push([t,r.i]); }
    else r.parts.forEach(x=>v.push([x.a,r.i]));
  });
  return v;
}

function lmZeichnen(){
  lmLayer.clearLayers();
  lmLinks().forEach(([a,p])=>{
    L.polyline([[a.lat,a.lng],[p.lat,p.lng]],{pane:"laermLinien",color:farbe("text-hinweis"),weight:1.5,interactive:false}).addTo(lmLayer);
    const A=map.latLngToLayerPoint([a.lat,a.lng]), P=map.latLngToLayerPoint([p.lat,p.lng]);
    let w=Math.atan2(P.y-A.y,P.x-A.x)*180/Math.PI; if(w>90) w-=180; if(w<-90) w+=180;
    const mitte=map.layerPointToLatLng(L.point((A.x+P.x)/2,(A.y+P.y)/2));
    L.marker(mitte,{pane:"laermPunkte",interactive:false,icon:L.divIcon({className:"lmDl",iconSize:[0,0],
      html:`<span style="transform:rotate(${w}deg) translate(-50%,-50%)">${Math.round(lmDist(a,p))} m</span>`})}).addTo(lmLayer);
  });
  LS.pts.forEach(p=>{
    const m=L.marker([p.lat,p.lng],{pane:"laermPunkte",draggable:true,title:LM_NAMEN[p.type]+" (verschiebbar)",
      icon:L.divIcon({className:"lmPt",iconSize:[0,0],html:`<i></i><b>${lmEsc(p.name)}</b>`})}).addTo(lmLayer);
    m.on("drag",e=>{ const ll=e.target.getLatLng(); p.lat=ll.lat; p.lng=ll.lng; });
    m.on("dragend",lmAlles);
  });
}
map.on("zoomend",()=>{ if(modusAktiv==="laerm") lmZeichnen(); });

/* Setzen: Typ wählen, dann in die Karte klicken/tippen. Am Handy endet das Setzen nach einem Punkt. */
function lmSetzenUm(t){
  lmSetzen=lmSetzen===t?null:t;
  document.querySelectorAll("[data-lm-setzen]").forEach(b=>b.classList.toggle("on",b.dataset.lmSetzen===lmSetzen));
  document.body.classList.toggle("setzen",!!lmSetzen);
  if(lmSetzen) status(`${LM_NAMEN[t]} setzen: in die Karte ${TOUCH?"tippen":"klicken"}.${TOUCH?"":" Esc beendet."}`,"info");
  else status("");
}
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&lmSetzen) lmSetzenUm(lmSetzen); });
map.on("click",e=>{
  if(modusAktiv!=="laerm"||!lmSetzen) return;
  const t=lmSetzen, n=lmVon(t).length+1;
  const p={id:LS.seq++,type:t,lat:e.latlng.lat,lng:e.latlng.lng,name:t==="I"?"I"+n:(n>1?t+n:t)};
  if(t==="A"){ const m=laermNaechster(LS.pts,p,"M",lmDist); p.mp=m?m.id:null; p.lm=""; }
  if(t==="I"){ p.gebiet=0; p.zeit="tag"; }
  LS.pts.push(p);
  if(t==="M") lmVon("A").forEach(a=>{ if(!lmById(a.mp)) a.mp=p.id; });
  if(isMob()) lmSetzenUm(t);
  lmAlles();
});
