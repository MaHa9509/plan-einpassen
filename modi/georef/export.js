"use strict";
/* Georeferenzierung: Export als GeoTIFF und KMZ */
/* ======================= GeoTIFF ======================= */
async function deflate(u8){
  const cs=new CompressionStream("deflate"), w=cs.writable.getWriter(); w.write(u8); w.close();
  return new Uint8Array(await new Response(cs.readable).arrayBuffer());
}
function writeGeoTiff(W,H,strips,rps,compressed,E,N,res,epsg){
  const entries=[
    [256,4,[W]],[257,4,[H]],[258,3,[8,8,8,8]],[259,3,[compressed?8:1]],[262,3,[2]],
    [273,4,strips.map(()=>0)],[277,3,[4]],[278,4,[rps]],[279,4,strips.map(s=>s.length)],[284,3,[1]],
    ...(compressed?[[317,3,[2]]]:[]),[338,3,[2]],
    [33550,12,[res,res,0]],[33922,12,[0,0,0,E,N,0]],
    [34735,3,[1,1,0,4, 1024,0,1,1, 1025,0,1,1, 3072,0,1,epsg, 3076,0,1,9001]]
  ];
  const tsize={3:2,4:4,12:8}, ifdOff=8, ifdLen=2+entries.length*12+4;
  let extra=ifdOff+ifdLen; const extraOffs=[];
  for(const [,t,v] of entries){ const n=tsize[t]*v.length;
    if(n>4){ if(extra%8) extra+=8-extra%8; extraOffs.push(extra); extra+=n; } else extraOffs.push(-1); }
  if(extra%8) extra+=8-extra%8;
  const offs=[]; let p=extra; strips.forEach(s=>{ offs.push(p); p+=s.length; });
  entries.find(e=>e[0]===273)[2]=offs;
  const buf=new ArrayBuffer(p), dv=new DataView(buf), u8=new Uint8Array(buf);
  dv.setUint16(0,0x4949); dv.setUint16(2,42,true); dv.setUint32(4,ifdOff,true); dv.setUint16(ifdOff,entries.length,true);
  entries.forEach(([tag,t,v],i)=>{
    const q0=ifdOff+2+i*12; dv.setUint16(q0,tag,true); dv.setUint16(q0+2,t,true); dv.setUint32(q0+4,v.length,true);
    let q=extraOffs[i]<0?q0+8:extraOffs[i]; if(extraOffs[i]>=0) dv.setUint32(q0+8,q,true);
    for(const x of v){ if(t===3){dv.setUint16(q,x,true);q+=2;} else if(t===4){dv.setUint32(q,x,true);q+=4;} else {dv.setFloat64(q,x,true);q+=8;} }
  });
  dv.setUint32(ifdOff+2+entries.length*12,0,true);
  strips.forEach((s,i)=>u8.set(s,offs[i]));
  return buf;
}
function renderRaster(){
  if(warpOn()) return renderRasterWarp();
  const epsg=+$("epsg").value, U=corners.map(utm);
  const E0=U[0][0], N0=U[0][1], Lc=U.map(([e,n])=>[e-E0,n-N0]);
  const Hinv=homography(Lc,srcPts()), Hf=homography(srcPts(),Lc);
  const SR=saveR(), Sc=saveRectPts().map(p=>applyH(Hf,p[0],p[1]));
  const es=Sc.map(p=>p[0]), ns=Sc.map(p=>p[1]);
  const minE=Math.min(...es), maxE=Math.max(...es), minN=Math.min(...ns), maxN=Math.max(...ns);
  let area=0; for(let i=0;i<4;i++){ const a=Sc[i],b=Sc[(i+1)%4]; area+=a[0]*b[1]-b[0]*a[1]; } area=Math.abs(area)/2;
  let res=Math.sqrt(area/(SR.w*SR.h));
  const MAX=MAXPX, big=Math.max((maxE-minE)/res,(maxN-minN)/res); if(big>MAX) res*=big/MAX;
  const Wd=Math.ceil((maxE-minE)/res), Ht=Math.ceil((maxN-minN)/res);
  const sd=src.canvas.getContext("2d").getImageData(0,0,src.w,src.h).data, sw=src.w, sh=src.h;
  const out=new Uint8Array(Wd*Ht*4);
  for(let r=0;r<Ht;r++){ const n=maxN-(r+0.5)*res;
    for(let c=0;c<Wd;c++){ const e=minE+(c+0.5)*res;
      let [x,y]=applyH(Hinv,e,n); x-=0.5; y-=0.5;
      if(x<SR.x-0.5||y<SR.y-0.5||x>SR.x+SR.w-0.5||y>SR.y+SR.h-0.5) continue;
      const x0=Math.max(0,Math.min(sw-1,Math.floor(x))), y0=Math.max(0,Math.min(sh-1,Math.floor(y)));
      const x1=Math.min(sw-1,x0+1), y1=Math.min(sh-1,y0+1);
      const fx=Math.min(1,Math.max(0,x-x0)), fy=Math.min(1,Math.max(0,y-y0));
      const o=(r*Wd+c)*4, i00=(y0*sw+x0)*4, i10=(y0*sw+x1)*4, i01=(y1*sw+x0)*4, i11=(y1*sw+x1)*4;
      for(let k=0;k<4;k++) out[o+k]=(sd[i00+k]*(1-fx)+sd[i10+k]*fx)*(1-fy)+(sd[i01+k]*(1-fx)+sd[i11+k]*fx)*fy+0.5;
    }
  }
  return {Wd,Ht,out,E:E0+minE,N:N0+maxN,res,epsg};
}
async function exportTiff(){
  const base=fileBase(); if(!base) return;
  status("GeoTIFF wird erstellt …","info");
  await new Promise(r=>setTimeout(r,30));
  try{
    const R=renderRaster(), rps=32, row=R.Wd*4, strips=[];
    const canZip=typeof CompressionStream!=="undefined";
    for(let r0=0;r0<R.Ht;r0+=rps){
      const rows=Math.min(rps,R.Ht-r0), s=R.out.slice(r0*row,(r0+rows)*row);
      if(canZip){ // Prädiktor 2 (horizontale Differenz)
        for(let r=0;r<rows;r++){ const b=r*row; for(let i=row-1;i>=4;i--) s[b+i]=(s[b+i]-s[b+i-4])&255; }
        strips.push(await deflate(s));
      } else strips.push(s);
    }
    const buf=writeGeoTiff(R.Wd,R.Ht,strips,rps,canZip,R.E,R.N,R.res,R.epsg);
    download(new Blob([buf],{type:"image/tiff"}),base+".tif");
    status(`Gespeichert: ${base}.tif (${R.Wd} × ${R.Ht} Pixel, ${R.res.toFixed(2)} m pro Pixel, ${(buf.byteLength/1048576).toFixed(1)} MB).`,"ok",10000);
  }catch(e){ console.error(e); status("Speichern nicht möglich. Ecken prüfen und noch einmal versuchen.","err",8000); }
}
$("exportBtn").onclick=exportTiff;

/* ======================= KMZ ======================= */
const CRC=(()=>{ const t=new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[n]=c>>>0; } return t; })();
function crc32(u8){ let c=0xFFFFFFFF; for(let i=0;i<u8.length;i++) c=CRC[(c^u8[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; }
function zipStore(files){
  const enc=new TextEncoder(), parts=[], central=[]; let off=0;
  files.forEach(f=>{
    const name=enc.encode(f.name), crc=crc32(f.data), h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true); h.setUint16(6,0x0800,true); h.setUint16(8,0,true);
    h.setUint16(10,0,true); h.setUint16(12,0x21,true); h.setUint32(14,crc,true); h.setUint32(18,f.data.length,true);
    h.setUint32(22,f.data.length,true); h.setUint16(26,name.length,true); h.setUint16(28,0,true);
    parts.push(new Uint8Array(h.buffer),name,f.data);
    const c=new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(8,0x0800,true); c.setUint16(10,0,true);
    c.setUint16(12,0,true); c.setUint16(14,0x21,true); c.setUint32(16,crc,true); c.setUint32(20,f.data.length,true); c.setUint32(24,f.data.length,true);
    c.setUint16(28,name.length,true); c.setUint32(42,off,true);
    central.push(new Uint8Array(c.buffer),name);
    off+=30+name.length+f.data.length;
  });
  const cdSize=central.reduce((s,p)=>s+p.length,0), e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true); e.setUint16(8,files.length,true); e.setUint16(10,files.length,true); e.setUint32(12,cdSize,true); e.setUint32(16,off,true);
  return new Blob([...parts,...central,new Uint8Array(e.buffer)],{type:"application/vnd.google-earth.kmz"});
}
/* Rechteckiger Plan: klassische LatLonBox mit Drehung (versteht jede Google-Earth-Version).
   Verzerrter Plan: vier freie Ecken (LatLonQuad). */
function latLonBox(K){
  const R=6378137, lat0=K.reduce((s,c)=>s+c.lat,0)/4, lon0=K.reduce((s,c)=>s+c.lng,0)/4, cl=Math.cos(lat0*Math.PI/180);
  const xy=K.map(c=>[(c.lng-lon0)*Math.PI/180*R*cl,(c.lat-lat0)*Math.PI/180*R]);
  const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const wT=d(xy[0],xy[1]), wB=d(xy[3],xy[2]), hL=d(xy[0],xy[3]), hR=d(xy[1],xy[2]);
  const ux=[xy[1][0]-xy[0][0],xy[1][1]-xy[0][1]], uy=[xy[3][0]-xy[0][0],xy[3][1]-xy[0][1]];
  const cosA=(ux[0]*uy[0]+ux[1]*uy[1])/(wT*hL);
  if(Math.abs(wT-wB)/wT>0.005||Math.abs(hL-hR)/hL>0.005||Math.abs(cosA)>0.005) return null;   // kein Rechteck
  const w=(wT+wB)/2, hh=(hL+hR)/2, rot=Math.atan2(ux[1],ux[0])*180/Math.PI;
  const dLat=hh/2/R*180/Math.PI, dLon=w/2/(R*cl)*180/Math.PI, f=v=>v.toFixed(8);
  return `<LatLonBox><north>${f(lat0+dLat)}</north><south>${f(lat0-dLat)}</south><east>${f(lon0+dLon)}</east><west>${f(lon0-dLon)}</west><rotation>${rot.toFixed(4)}</rotation></LatLonBox>`;
}
function kmlGeom(K,q){ return latLonBox(K)||`<gx:LatLonQuad><coordinates>${q}</coordinates></gx:LatLonQuad>`; }
$("kmzBtn").onclick=async()=>{
  const base=fileBase(); if(!base||!src) return;
  if(warpOn()) return exportKmzWarp(base);
  const SR=saveR(), cc=document.createElement("canvas"); cc.width=SR.w; cc.height=SR.h;
  cc.getContext("2d").drawImage(src.canvas,SR.x,SR.y,SR.w,SR.h,0,0,SR.w,SR.h);
  const png=new Uint8Array(await (await new Promise(r=>cc.toBlob(r,"image/png"))).arrayBuffer());
  const f=imgToWorldFn(), K=saveRectPts().map(p=>unW(f(p)));
  const q=[3,2,1,0].map(i=>`${K[i].lng.toFixed(8)},${K[i].lat.toFixed(8)}`).join(" ");
  const esc=s=>s.replace(/[<>&]/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;"}[c]));
  const kml=`<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2">
<GroundOverlay><name>${esc(base)}</name><color>ffffffff</color><Icon><href>files/plan.png</href></Icon>
${kmlGeom(K,q)}</GroundOverlay></kml>`;
  download(zipStore([{name:"doc.kml",data:new TextEncoder().encode(kml)},{name:"files/plan.png",data:png}]),base+".kmz");
  status(`Gespeichert: ${base}.kmz`,"ok",6000);
};
