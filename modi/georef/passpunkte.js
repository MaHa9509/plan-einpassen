"use strict";
/* Georeferenzierung: Passpunkte */
/* ======================= Passpunkte ======================= */
function setGcpMode(on){
  if(on&&pinMode) setPinMode(false);
  gcpMode=on; pending=null;
  $("gcpBtn").textContent=on?"Passpunkte setzen beenden":"Passpunkte setzen";
  $("gcpBtn").className=on?"on":"sec";
  document.body.classList.toggle("gcpmode",on); updateMobBar();
  if(on&&!isMob()) openStep(3);
  if(on) status(passpunktAnleitung(gcps.length,false)||"Für einen weiteren Passpunkt eine markante Stelle im Plan anklicken.","info");
  else { status(""); hideLoupe(); }
  redraw();
}
$("gcpBtn").onclick=()=>{ if(!src){ status("Zuerst einen Plan laden.","warn",4000); return; } setGcpMode(!gcpMode); };
$("gcpClear").onclick=()=>{ pushHist(); gcps=[]; pending=null; renderGcpList(); redraw(); };

map.on("mousemove",e=>{ if(gcpMode) showLoupe(e.latlng,{x:e.originalEvent.clientX,y:e.originalEvent.clientY}); });
map.on("mouseout",()=>{ if(gcpMode) hideLoupe(); });
map.on("click",e=>{
  if(!gcpMode||!src) return;
  if(!pending){
    const ip=planInv()(W(e.latlng));
    if(!(ip[0]>=0&&ip[1]>=0&&ip[0]<=src.w&&ip[1]<=src.h)){ status("Dieser Punkt liegt nicht auf dem Plan. Zuerst auf den Plan klicken.","warn",5000); return; }
    pending={img:ip,ll:e.latlng};
    const nah=passpunktNah(gcps.map(g=>g.img),ip,src.w,src.h);
    if(nah) status(`Dieser Punkt liegt nah an Punkt ${nah}; weiter verteilte Punkte geben ein genaueres Ergebnis. `+passpunktAnleitung(gcps.length,true),"warn");
    else status(passpunktAnleitung(gcps.length,true),"info");
    redraw();
  } else {
    pushHist();
    gcps.push({img:pending.img,ll:[e.latlng.lat,e.latlng.lng]}); pending=null;
    if(!fitGcps()){ gcps.pop(); hist.pop(); status("Dieser Punkt passt nicht zu den anderen und wurde verworfen. Genauer setzen.","warn",7000); redraw(); return; }
    renderGcpList(); redraw();
    const n=gcps.length, a=ampel(residuals(),$("gcpMethod").value);
    if(n<3) status(`Punkt ${n} gesetzt. `+passpunktAnleitung(n,false),"ok");
    else status(a.text+" Weitere Punkte sind möglich, sonst „Passpunkte setzen beenden“.",{gruen:"ok",gelb:"warn",rot:"err"}[a.stufe],10000);
  }
});

function fitGcps(){
  const n=gcps.length; if(!n) return true;
  const I=gcps.map(g=>g.img), T=gcps.map(g=>W(L.latLng(g.ll[0],g.ll[1])));
  let f;
  if(n===1){
    const cur=imgToWorldFn(), p=cur(I[0]), d=[T[0][0]-p[0],T[0][1]-p[1]];
    f=q=>{ const r=cur(q); return [r[0]+d[0],r[1]+d[1]]; };
  } else {
    const ni=normalizer(I), nt=normalizer(T), In=I.map(ni.f), Tn=T.map(nt.f);
    const m=$("gcpMethod").value, lin=WARP_MIN[m]?"auto":m;
    if(lin==="helmert"||(lin==="auto"&&$("keepShape").checked)||n===2){
      const A=[],b=[]; In.forEach(([x,y],i)=>{ A.push([x,-y,1,0]); b.push(Tn[i][0]); A.push([y,x,0,1]); b.push(Tn[i][1]); });
      const p=lsq(A,b); f=q=>{ const [x,y]=ni.f(q); return nt.inv([p[0]*x-p[1]*y+p[2],p[1]*x+p[0]*y+p[3]]); };
    } else if(n===3||lin==="affin"){
      const A=[],b=[]; In.forEach(([x,y],i)=>{ A.push([x,y,1,0,0,0]); b.push(Tn[i][0]); A.push([0,0,0,x,y,1]); b.push(Tn[i][1]); });
      const p=lsq(A,b); f=q=>{ const [x,y]=ni.f(q); return nt.inv([p[0]*x+p[1]*y+p[2],p[3]*x+p[4]*y+p[5]]); };
    } else {
      const H=homography(In,Tn); f=q=>{ const [x,y]=ni.f(q); return nt.inv(applyH(H,x,y)); };
    }
  }
  const nc=srcPts().map(f).map(unW);
  const cp=nc.map(ll=>{const p=map.latLngToContainerPoint(ll); return [p.x,p.y];});
  if(!isConvex(cp)) return false;
  corners=nc; return true;
}

function residuals(){
  if(!gcps.length||!src) return [];
  const cur=planFwd();
  return gcps.map(g=>map.distance(unW(cur(g.img)),L.latLng(g.ll[0],g.ll[1])));
}
function renderGcpList(){
  const r=residuals(), el=$("gcpList");
  $("gcpAusrichten").style.display=gcps.length>=2?"":"none";
  if(!gcps.length){ el.innerHTML=""; $("gcpClear").style.display="none"; return; }
  $("gcpClear").style.display="";
  const rms=Math.sqrt(r.reduce((s,v)=>s+v*v,0)/r.length);
  const fmt=v=>v.toLocaleString("de-DE",{maximumFractionDigits:1,minimumFractionDigits:1});
  el.innerHTML=gcps.map((g,i)=>`<div><span>Punkt ${i+1}: <span class="${r[i]>Math.max(2,rms*2.5)&&gcps.length>2?"bad":""}">${gcps.length>1?fmt(r[i])+" m Abweichung":"verschoben"}</span></span><button data-i="${i}" title="Punkt löschen">✕</button></div>`).join("")
    +(gcps.length>1?`<div style="border:none"><b>Mittlere Abweichung: ${fmt(rms)} m</b></div>`:"");
  el.querySelectorAll("button").forEach(b=>b.onclick=()=>{ pushHist(); gcps.splice(+b.dataset.i,1); if(gcps.length) fitGcps(); renderGcpList(); redraw(); });
}
function drawGcps(ok){
  gcpLayer.clearLayers();
  if(!src||!ok) return;
  const cur=planFwd();
  gcps.forEach((g,i)=>{
    const a=unW(cur(g.img)), b=L.latLng(g.ll[0],g.ll[1]);
    L.polyline([a,b],{color:farbe("marke-plan"),weight:2,interactive:false}).addTo(gcpLayer);
    L.circleMarker(a,{radius:5,color:farbe("marke-karte"),fillColor:farbe("marke-karte"),fillOpacity:1,weight:2,interactive:false}).addTo(gcpLayer);
    L.circleMarker(b,{radius:6,color:farbe("marke-plan"),fill:false,weight:2,interactive:false}).addTo(gcpLayer)
      .bindTooltip(String(i+1),{permanent:true,direction:"right",offset:[6,0],className:"gcpNr"});
  });
  if(pending) L.circleMarker(unW(cur(pending.img)),{radius:7,color:farbe("marke-karte"),weight:3,fill:false,interactive:false}).addTo(gcpLayer);
  if(gcps.length) renderGcpListLight();
}
let rlTimer=null; function renderGcpListLight(){ clearTimeout(rlTimer); rlTimer=setTimeout(renderGcpList,150); }
/* Plan wieder genau auf die Passpunkte rechnen, z. B. nach Verschieben oder Drehen von Hand */
$("gcpAusrichten").onclick=()=>{
  if(!src||gcps.length<2) return;
  pushHist();
  if(!fitGcps()){ hist.pop(); return status("Ausrichten nicht möglich: Passpunkte liegen ungünstig. Einen Punkt löschen oder genauer setzen.","warn",6000); }
  renderGcpList(); redraw(); status("Plan an die Passpunkte ausgerichtet.","ok",4000);
};
