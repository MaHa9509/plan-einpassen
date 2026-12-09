"use strict";
/* Georeferenzierung: Entzerrung (nichtlinear), Vorschau, GeoTIFF/KMZ entzerrt */
/* ======================= Entzerrung (nichtlinear) =======================
   Linearer Grundfit (Ecken) + Restverzerrung aus den Passpunkten.
   Vorwärts: Bild -> Welt, rückwärts: Welt -> Bild (eigener Fit + Nachiteration). */
const WARP_MIN={poly2:6,tps:3,mesh:3};
const METHOD_HINT={
  auto:"Form beibehalten an: Helmert. Sonst ab 3 Punkten affin, ab 4 projektiv.",
  helmert:"Nur verschieben, drehen, gleichmäßig skalieren.",
  affin:"Zusätzlich Scherung und unterschiedliche Maßstäbe in x/y.",
  projektiv:"Für schräg fotografierte Pläne.",
  poly2:"Gleicht leichte Krümmungen aus. Punkte gut über den ganzen Plan verteilen, sonst schlägt der Rand aus.",
  tps:"Passpunkte sitzen exakt, dazwischen weich verbogen. Abweichung ist daher immer 0 – Kontrolle mit einem zusätzlichen Prüfpunkt.",
  mesh:"Passpunkte sitzen exakt, dazwischen je Dreieck linear. Planecken bleiben beim Grundfit. Abweichung ist daher immer 0."
};
function updateMethodHint(){ $("methodHint").textContent=METHOD_HINT[$("gcpMethod").value]||""; }
$("gcpMethod").onchange=e=>{ updateMethodHint(); e.target.blur(); if(!src||!corners.length) return;
  pushHist(); fitGcps(); renderGcpList(); redraw();
  const m=WARP_MIN[e.target.value]; if(m&&gcps.length<m) status(`Für dieses Verfahren mindestens ${m} Passpunkte setzen.`,"info",6000); };
updateMethodHint();
function warpOn(){ const m=WARP_MIN[$("gcpMethod").value]; return !!(m&&src&&corners.length&&gcps.length>=m); }

function tpsFit(P,V){
  const n=P.length, U=r2=>r2>1e-20?r2*Math.log(r2)/2:0, d2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2;
  const A=P.map(p=>[...P.map(q=>U(d2(p,q))),1,p[0],p[1]]);
  A.push([...P.map(()=>1),0,0,0],[...P.map(p=>p[0]),0,0,0],[...P.map(p=>p[1]),0,0,0]);
  const wx=solve(A,[...V.map(v=>v[0]),0,0,0]), wy=solve(A,[...V.map(v=>v[1]),0,0,0]);
  return p=>{ let x=wx[n]+wx[n+1]*p[0]+wx[n+2]*p[1], y=wy[n]+wy[n+1]*p[0]+wy[n+2]*p[1];
    for(let i=0;i<n;i++){ const u=U(d2(p,P[i])); x+=wx[i]*u; y+=wy[i]*u; } return [x,y]; };
}
function poly2Fit(P,V){
  const B=p=>[1,p[0],p[1],p[0]*p[0],p[0]*p[1],p[1]*p[1]], A=P.map(B);
  const cx=lsq(A,V.map(v=>v[0])), cy=lsq(A,V.map(v=>v[1]));
  return p=>{ const b=B(p); let x=0,y=0; for(let i=0;i<6;i++){ x+=cx[i]*b[i]; y+=cy[i]*b[i]; } return [x,y]; };
}
function delaunay(P){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity; P.forEach(p=>{x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1]);});
  const d=Math.max(x1-x0,y1-y0)||1, mx=(x0+x1)/2, my=(y0+y1)/2, n=P.length;
  const pts=[...P,[mx-20*d,my-d],[mx,my+20*d],[mx+20*d,my-d]];
  const circ=t=>{ const [a,b,c]=t.map(i=>pts[i]), D=2*(a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1]));
    if(Math.abs(D)<1e-18) return [0,0,Infinity];
    const A2=a[0]**2+a[1]**2, B2=b[0]**2+b[1]**2, C2=c[0]**2+c[1]**2;
    const ux=(A2*(b[1]-c[1])+B2*(c[1]-a[1])+C2*(a[1]-b[1]))/D, uy=(A2*(c[0]-b[0])+B2*(a[0]-c[0])+C2*(b[0]-a[0]))/D;
    return [ux,uy,(ux-a[0])**2+(uy-a[1])**2]; };
  let tris=[{v:[n,n+1,n+2]}]; tris[0].c=circ(tris[0].v);
  for(let i=0;i<n;i++){ const p=pts[i], keep=[], edges=[];
    tris.forEach(t=>{ if((p[0]-t.c[0])**2+(p[1]-t.c[1])**2<t.c[2]) [[t.v[0],t.v[1]],[t.v[1],t.v[2]],[t.v[2],t.v[0]]].forEach(e=>{
        const k=edges.findIndex(f=>(f[0]===e[0]&&f[1]===e[1])||(f[0]===e[1]&&f[1]===e[0])); if(k>=0) edges.splice(k,1); else edges.push(e); });
      else keep.push(t); });
    edges.forEach(e=>{ const t={v:[e[0],e[1],i]}; t.c=circ(t.v); keep.push(t); }); tris=keep; }
  return tris.map(t=>t.v).filter(v=>v.every(i=>i<n));
}
function meshFit(P,V,anchors){
  const pts=[...P,...anchors], vec=[...V,...anchors.map(()=>[0,0])], T=delaunay(pts);
  return p=>{
    for(const [i,j,k] of T){ const a=pts[i],b=pts[j],c=pts[k];
      const D=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]); if(Math.abs(D)<1e-18) continue;
      const l1=((b[1]-c[1])*(p[0]-c[0])+(c[0]-b[0])*(p[1]-c[1]))/D, l2=((c[1]-a[1])*(p[0]-c[0])+(a[0]-c[0])*(p[1]-c[1]))/D, l3=1-l1-l2;
      if(l1>=-1e-9&&l2>=-1e-9&&l3>=-1e-9) return [l1*vec[i][0]+l2*vec[j][0]+l3*vec[k][0],l1*vec[i][1]+l2*vec[j][1]+l3*vec[k][1]]; }
    return [0,0]; };
}
function grow(Q,f){ const m=[Q.reduce((s,p)=>s+p[0],0)/Q.length,Q.reduce((s,p)=>s+p[1],0)/Q.length]; return Q.map(p=>[m[0]+(p[0]-m[0])*f,m[1]+(p[1]-m[1])*f]); }

let warpCache=null;
function buildWarp(){
  const m=$("gcpMethod").value, key=m+snap();
  if(warpCache&&warpCache.key===key) return warpCache;
  const cur=imgToWorldFn(), inv=worldToImgFn();
  const I=gcps.map(g=>g.img), T=gcps.map(g=>W(L.latLng(g.ll[0],g.ll[1])));
  const ni=normalizer([...I,...srcPts()]), nt=normalizer([...T,...srcPts().map(cur)]);
  const dF=I.map((p,i)=>{ const c=cur(p); return [T[i][0]-c[0],T[i][1]-c[1]]; });
  const dI=T.map((p,i)=>{ const c=inv(p); return [I[i][0]-c[0],I[i][1]-c[1]]; });
  const Pi=I.map(ni.f), Pt=T.map(nt.f), zero=()=>[0,0];
  let fF=zero, fI=zero;
  try{
    if(m==="tps"){ fF=tpsFit(Pi,dF); fI=tpsFit(Pt,dI); }
    else if(m==="poly2"){ fF=poly2Fit(Pi,dF); fI=poly2Fit(Pt,dI); }
    else { fF=meshFit(Pi,dF,grow(srcPts(),1.05).map(ni.f)); fI=meshFit(Pt,dI,grow(srcPts().map(cur),1.05).map(nt.f)); }
  }catch(e){ console.warn("Entzerrung nicht lösbar",e); status("Passpunkte liegen ungünstig (z. B. doppelt oder auf einer Linie).","warn",6000); }
  const fwd=q=>{ const c=cur(q), d=fF(ni.f(q)); return [c[0]+d[0],c[1]+d[1]]; };
  const bwd=p=>{ const c=inv(p), d=fI(nt.f(p)); let q=[c[0]+d[0],c[1]+d[1]];
    for(let k=0;k<2;k++){ const f=fwd(q), a=inv(f); q=[q[0]+c[0]-a[0],q[1]+c[1]-a[1]]; }   // Nachiteration: passt exakt zu fwd
    return q; };
  warpCache={key,fwd,inv:bwd}; return warpCache;
}
function planFwd(){ return warpOn()?buildWarp().fwd:imgToWorldFn(); }
function planInv(){ return warpOn()?buildWarp().inv:worldToImgFn(); }
function outline(R,n){ const o=[]; const E=[[R.x,R.y],[R.x+R.w,R.y],[R.x+R.w,R.y+R.h],[R.x,R.y+R.h]];
  for(let e=0;e<4;e++){ const a=E[e],b=E[(e+1)%4]; for(let i=0;i<n;i++) o.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]); } return o; }

/* Quellpixel (optional verkleinert) */
let srcCache={};
function srcData(maxDim){
  const k=Math.min(1,maxDim/Math.max(src.w,src.h)), key=k.toFixed(4);
  if(!srcCache[key]){ let c=src.canvas;
    if(k<1){ c=document.createElement("canvas"); c.width=Math.max(1,Math.round(src.w*k)); c.height=Math.max(1,Math.round(src.h*k)); c.getContext("2d").drawImage(src.canvas,0,0,c.width,c.height); }
    srcCache[key]={d:c.getContext("2d").getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height,k:c.width/src.w}; }
  return srcCache[key];
}
/* Ziel-Raster füllen: toImg(x,y) liefert für Rasterkoordinaten die Bildpixel.
   Gerechnet wird auf einem 8er-Gitter, dazwischen linear interpoliert (schnell, Fehler << 1 Pixel). */
function resample(Wd,Ht,toImg,S,SR){
  const st=8, gw=Math.ceil(Wd/st)+2, gh=Math.ceil(Ht/st)+2, G=new Float64Array(gw*gh*2);
  for(let j=0;j<gh;j++) for(let i=0;i<gw;i++){ const q=toImg(i*st,j*st), o=(j*gw+i)*2; G[o]=q[0]; G[o+1]=q[1]; }
  const out=new Uint8Array(Wd*Ht*4), sd=S.d, sw=S.w, sh=S.h, k=S.k;
  for(let r=0;r<Ht;r++){ const v=(r+0.5)/st, j=Math.floor(v), fy=v-j;
    for(let c=0;c<Wd;c++){ const u=(c+0.5)/st, i=Math.floor(u), fx=u-i, o0=(j*gw+i)*2, o1=o0+gw*2;
      let x=(G[o0]*(1-fx)+G[o0+2]*fx)*(1-fy)+(G[o1]*(1-fx)+G[o1+2]*fx)*fy;
      let y=(G[o0+1]*(1-fx)+G[o0+3]*fx)*(1-fy)+(G[o1+1]*(1-fx)+G[o1+3]*fx)*fy;
      if(!(x>=SR.x&&y>=SR.y&&x<=SR.x+SR.w&&y<=SR.y+SR.h)) continue;
      x=x*k-0.5; y=y*k-0.5;
      const x0=Math.max(0,Math.min(sw-1,Math.floor(x))), y0=Math.max(0,Math.min(sh-1,Math.floor(y)));
      const x1=Math.min(sw-1,x0+1), y1=Math.min(sh-1,y0+1);
      const ax=Math.min(1,Math.max(0,x-x0)), ay=Math.min(1,Math.max(0,y-y0));
      const p=(r*Wd+c)*4, i00=(y0*sw+x0)*4, i10=(y0*sw+x1)*4, i01=(y1*sw+x0)*4, i11=(y1*sw+x1)*4;
      for(let q=0;q<4;q++) out[p+q]=(sd[i00+q]*(1-ax)+sd[i10+q]*ax)*(1-ay)+(sd[i01+q]*(1-ax)+sd[i11+q]*ax)*ay+0.5;
    }
  }
  return out;
}
function toCanvas(Wd,Ht,out){ const c=document.createElement("canvas"); c.width=Wd; c.height=Ht;
  c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(out.buffer),Wd,Ht),0,0); return c; }

/* Vorschau in der Karte */
let warpOverlay=null, warpPrevKey=null, warpTimer=null;
function hideWarpPreview(){ clearTimeout(warpTimer); if(warpOverlay){ map.removeLayer(warpOverlay); warpOverlay=null; } warpPrevKey=null; }
function scheduleWarpPreview(){
  if(warpOverlay) warpOverlay.getElement().style.visibility=planVisible?"visible":"hidden";
  const key=$("gcpMethod").value+snap(); if(key===warpPrevKey) return;
  clearTimeout(warpTimer); warpTimer=setTimeout(()=>{
    if(!warpOn()) return;
    const w=buildWarp(), O=outline({x:0,y:0,w:src.w,h:src.h},24).map(w.fwd);
    const xs=O.map(p=>p[0]), ys=O.map(p=>p[1]), x0=Math.min(...xs), y0=Math.min(...ys), x1=Math.max(...xs), y1=Math.max(...ys);
    const MAXP=TOUCH?1200:2000, px=Math.max(x1-x0,y1-y0)/MAXP, Wd=Math.max(1,Math.ceil((x1-x0)/px)), Ht=Math.max(1,Math.ceil((y1-y0)/px));
    const out=resample(Wd,Ht,(x,y)=>w.inv([x0+x*px,y0+y*px]),srcData(MAXP*1.5),{x:0,y:0,w:src.w,h:src.h});
    toCanvas(Wd,Ht,out).toBlob(b=>{
      const url=URL.createObjectURL(b), bounds=L.latLngBounds(unW([x0,y0+Ht*px]),unW([x0+Wd*px,y0]));
      if(warpOverlay){ URL.revokeObjectURL(warpOverlay._url); warpOverlay.setUrl(url); warpOverlay.setBounds(bounds); }
      else warpOverlay=L.imageOverlay(url,bounds,{opacity:+$("opacity").value,interactive:false,className:"planWarp"}).addTo(map);
      warpOverlay.getElement().style.visibility=planVisible?"visible":"hidden";
      warpPrevKey=key;
    },"image/png");
  },120);
}

/* GeoTIFF entzerrt */
function renderRasterWarp(){
  const epsg=+$("epsg").value, w=buildWarp(), SR=saveR();
  const O=outline(SR,24).map(q=>utm(unW(w.fwd(q))));
  const es=O.map(p=>p[0]), ns=O.map(p=>p[1]), minE=Math.min(...es), maxE=Math.max(...es), minN=Math.min(...ns), maxN=Math.max(...ns);
  let area=0; for(let i=0;i<O.length;i++){ const a=O[i],b=O[(i+1)%O.length]; area+=a[0]*b[1]-b[0]*a[1]; } area=Math.abs(area)/2;
  let res=Math.sqrt(area/(SR.w*SR.h)); const big=Math.max((maxE-minE)/res,(maxN-minN)/res); if(big>MAXPX) res*=big/MAXPX;
  const Wd=Math.ceil((maxE-minE)/res), Ht=Math.ceil((maxN-minN)/res);
  const out=resample(Wd,Ht,(x,y)=>w.inv(W(unUtm([minE+x*res,maxN-y*res]))),srcData(1e9),SR);
  return {Wd,Ht,out,E:minE,N:maxN,res,epsg};
}
/* KMZ entzerrt: nordausgerichtetes PNG in geografischen Koordinaten, LatLonBox ohne Drehung */
async function exportKmzWarp(base){
  status("KMZ wird entzerrt …","info"); await new Promise(r=>setTimeout(r,30));
  try{
    const w=buildWarp(), SR=saveR(), O=outline(SR,24).map(q=>unW(w.fwd(q)));
    const la=O.map(p=>p.lat), lo=O.map(p=>p.lng), N=Math.max(...la), S=Math.min(...la), E=Math.max(...lo), Wl=Math.min(...lo);
    const cl=Math.cos((N+S)/2*Math.PI/180), wm=(E-Wl)*cl, hm=N-S;           // Seitenverhältnis in Metern
    let px=Math.sqrt(wm*hm/(SR.w*SR.h)); const big=Math.max(wm/px,hm/px); if(big>MAXPX) px*=big/MAXPX;
    const Wd=Math.max(1,Math.ceil(wm/px)), Ht=Math.max(1,Math.ceil(hm/px)), dLo=(E-Wl)/Wd, dLa=(N-S)/Ht;
    const out=resample(Wd,Ht,(x,y)=>w.inv(W(L.latLng(N-y*dLa,Wl+x*dLo))),srcData(1e9),SR);
    const png=new Uint8Array(await (await new Promise(r=>toCanvas(Wd,Ht,out).toBlob(r,"image/png"))).arrayBuffer());
    const f=v=>v.toFixed(8), esc=s=>s.replace(/[<>&]/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;"}[c]));
    const kml=`<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<GroundOverlay><name>${esc(base)}</name><color>ffffffff</color><Icon><href>files/plan.png</href></Icon>
<LatLonBox><north>${f(N)}</north><south>${f(S)}</south><east>${f(E)}</east><west>${f(Wl)}</west><rotation>0</rotation></LatLonBox></GroundOverlay></kml>`;
    download(zipStore([{name:"doc.kml",data:new TextEncoder().encode(kml)},{name:"files/plan.png",data:png}]),base+".kmz");
    status(`Gespeichert: ${base}.kmz (entzerrt, ${Wd} × ${Ht} Pixel)`,"ok",8000);
  }catch(e){ console.error(e); status("KMZ erstellen nicht möglich. GeoTIFF speichern oder noch einmal versuchen.","err",8000); }
}
