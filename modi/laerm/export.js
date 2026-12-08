"use strict";
/* Lärmmessung: A4-Blatt als Bild (PNG), Bild kopieren, Drucken, Tabelle kopieren.
   Gezeichnet wird in Blatt-Koordinaten (1100 × 778), unabhängig davon, wie stark das Blatt am Bildschirm verkleinert ist. */

/* Kachel für das Bild: Kopie mit CORS laden; Dienste ohne CORS fehlen im Bild (null) */
function lmKachel(t){
  return new Promise(ok=>{
    if(t.tagName==="CANVAS"){ try{ t.getContext("2d").getImageData(0,0,1,1); ok(t); }catch(e){ ok(null); } return; }
    const i=new Image(); i.crossOrigin="anonymous"; i.onload=()=>ok(i); i.onerror=()=>ok(null); i.src=t.src;
  });
}
/* Warten, bis die Kacheln im Ausschnitt geladen sind (höchstens 5 s) */
async function lmKachelnFertig(){
  const ende=Date.now()+5000;
  do await new Promise(r=>setTimeout(r,250));
  while(Date.now()<ende&&$("map").querySelector("img.leaflet-tile:not(.leaflet-tile-loaded)"));
}

async function lmBlattBild(){
  const sr=lmBlatt.getBoundingClientRect(), s=sr.width/LM_BLATT.b;
  const R=el=>{ const r=el.getBoundingClientRect(); return {x:(r.left-sr.left)/s,y:(r.top-sr.top)/s,w:r.width/s,h:r.height/s}; };
  const m=R($("map"));
  const kacheln=[...$("map").querySelectorAll(".leaflet-tile-loaded")].map(t=>({t,r:R(t),o:+getComputedStyle(t.closest(".leaflet-layer")||t).opacity}));
  const bilder=await Promise.all(kacheln.map(k=>lmKachel(k.t)));
  const cv=document.createElement("canvas"); cv.width=LM_BLATT.b*2; cv.height=LM_BLATT.h*2;
  const c=cv.getContext("2d"); c.scale(2,2); c.fillStyle="#fff"; c.fillRect(0,0,LM_BLATT.b,LM_BLATT.h); c.textBaseline="middle";
  // Karte
  c.save(); c.beginPath(); c.rect(m.x,m.y,m.w,m.h); c.clip(); c.fillStyle="#ddd"; c.fillRect(m.x,m.y,m.w,m.h);
  kacheln.forEach((k,i)=>{ if(bilder[i]){ c.globalAlpha=k.o; c.drawImage(bilder[i],k.r.x,k.r.y,k.r.w,k.r.h); } }); c.globalAlpha=1;
  const cp=p=>{ const q=map.latLngToContainerPoint([p.lat,p.lng]); return {x:q.x+m.x,y:q.y+m.y}; };
  lmLinks().forEach(([a,p])=>{
    const A=cp(a), P=cp(p);
    c.strokeStyle="#8a5a4a"; c.lineWidth=1.5; c.beginPath(); c.moveTo(A.x,A.y); c.lineTo(P.x,P.y); c.stroke();
    let w=Math.atan2(P.y-A.y,P.x-A.x); if(w>Math.PI/2) w-=Math.PI; if(w<-Math.PI/2) w+=Math.PI;
    const txt=Math.round(lmDist(a,p))+" m";
    c.save(); c.translate((A.x+P.x)/2,(A.y+P.y)/2); c.rotate(w); c.font="12px Arial"; const b=c.measureText(txt).width+6;
    c.fillStyle="rgba(255,255,255,.9)"; c.fillRect(-b/2,-8,b,16); c.fillStyle="#000"; c.textAlign="center"; c.fillText(txt,0,0.5); c.restore();
  });
  LS.pts.forEach(p=>{
    const q=cp(p);
    c.beginPath(); c.arc(q.x,q.y,5,0,2*Math.PI); c.fillStyle="#000"; c.fill(); c.lineWidth=1.5; c.strokeStyle="#fff"; c.stroke();
    c.font="600 12px Arial"; const b=c.measureText(p.name).width+6;
    c.fillStyle="rgba(255,255,255,.95)"; c.fillRect(q.x+7,q.y-20,b,16);
    c.strokeStyle="#555"; c.lineWidth=1; c.strokeRect(q.x+7.5,q.y-19.5,b-1,15);
    c.fillStyle="#000"; c.fillText(p.name,q.x+10,q.y-11.5);
  });
  const sl=$("map").querySelector(".leaflet-control-scale-line");
  if(sl){ const r=R(sl);
    c.fillStyle="rgba(255,255,255,.85)"; c.fillRect(r.x,r.y,r.w,r.h); c.strokeStyle="#555"; c.lineWidth=2;
    c.beginPath(); c.moveTo(r.x+1,r.y); c.lineTo(r.x+1,r.y+r.h-1); c.lineTo(r.x+r.w-1,r.y+r.h-1); c.lineTo(r.x+r.w-1,r.y); c.stroke();
    c.font="11px Arial"; c.fillStyle="#333"; c.fillText(sl.textContent,r.x+5,r.y+r.h/2); }
  c.restore();
  lmLegendeZeichnen(c,R);
  // Rahmen
  c.strokeStyle="#888"; c.lineWidth=1; c.strokeRect(0.5,0.5,LM_BLATT.b-1,LM_BLATT.h-1);
  c.beginPath(); c.moveTo(m.x+m.w+0.5,0); c.lineTo(m.x+m.w+0.5,LM_BLATT.h); c.stroke();
  return {cv,fehlen:bilder.filter(b=>!b).length};
}

/* Text in eine Breite umbrechen */
function lmZeilen(c,text,breite){
  const z=[]; text.split("\n").forEach(line=>{ let cur="";
    line.split(" ").forEach(wd=>{ const t=cur?cur+" "+wd:wd; if(c.measureText(t).width>breite&&cur){ z.push(cur); cur=wd; } else cur=t; }); z.push(cur); });
  return z;
}
function lmLegendeZeichnen(c,R){
  c.fillStyle="#000";
  const lt=R($("lmLTitel")); c.font="15px Arial";
  lmZeilen(c,LS.title,lt.w).forEach((z,k)=>c.fillText(z,lt.x,lt.y+10+k*19.5));
  lmBlatt.querySelectorAll("#lmLegende h3, #lmLegende h4").forEach(h=>{ const r=R(h); c.font=(h.tagName==="H3"?"600 14px":"13px")+" Arial"; c.fillText(h.textContent,r.x,r.y+r.h/2); });
  c.font="13px Arial";
  lmBlatt.querySelectorAll("#lmLegende .li").forEach(li=>{
    const sym=li.firstElementChild, r=R(sym), cy=r.y+r.h/2;
    if(sym.classList.contains("dot")){ c.beginPath(); c.arc(r.x+5,cy,5,0,2*Math.PI); c.fill(); }
    else { c.strokeStyle="#8a5a4a"; c.lineWidth=1.5; c.beginPath(); c.moveTo(r.x,cy); c.lineTo(r.x+r.w,cy); c.stroke(); }
    c.fillText(li.textContent.trim(),r.x+r.w+10,cy);
  });
  const st=R($("lmStand")); c.font="11px Arial"; c.fillStyle="#5b6670"; c.fillText($("lmStand").textContent,st.x,st.y+st.h/2);
  const na=R(lmBlatt.querySelector("#lmLegende .foot svg"));
  c.save(); c.translate(na.x,na.y); c.scale(na.w/22,na.h/40);
  c.beginPath(); c.moveTo(11,2); c.lineTo(20,34); c.lineTo(11,27); c.lineTo(2,34); c.closePath(); c.fillStyle="#fff"; c.fill(); c.strokeStyle="#000"; c.lineWidth=1.4; c.stroke();
  c.beginPath(); c.moveTo(11,2); c.lineTo(11,27); c.lineTo(2,34); c.closePath(); c.fillStyle="#000"; c.fill(); c.restore();
  const ft=R(lmBlatt.querySelector("#lmLegende .foot div")); c.font="11px Arial"; c.fillStyle="#000";
  const fl=lmZeilen(c,"Kartengrundlage:\n"+$("lmQuelle").textContent,ft.w);
  fl.forEach((z,k)=>c.fillText(z,ft.x,ft.y+ft.h-(fl.length-k-0.5)*14));
}

/* Blatt als PNG; am Handy dafür kurz die Blatt-Ansicht zeigen */
async function lmBlattPng(){
  if(lmSetzen) lmSetzenUm(lmSetzen);
  const vorher=lmBlattAn(); if(!vorher) lmBlattUmschalten(true);
  try{
    await lmKachelnFertig(); const {cv,fehlen}=await lmBlattBild();
    if(fehlen) status("Ein Teil der Karte ließ sich nicht ins Bild übernehmen. Bitte kurz warten und noch einmal versuchen.","err",7000);
    return await new Promise((ok,fehler)=>cv.toBlob(b=>b?ok(b):fehler(new Error("leer")),"image/png"));
  }finally{ if(!vorher) lmBlattUmschalten(false); }
}
const lmDatum=()=>new Date().toLocaleDateString("de-DE").replace(/\./g,"-");
$("lmPng").onclick=async()=>{
  try{ download(await lmBlattPng(),"Lageplan_"+lmDateiname()+"_"+lmDatum()+".png"); }
  catch(e){ console.error(e); status("Bild konnte nicht erstellt werden.","err",6000); }
};
$("lmBildKopie").onclick=async()=>{
  try{ await navigator.clipboard.write([new ClipboardItem({"image/png":lmBlattPng()})]); status("Bild kopiert, z. B. in Word einfügen.","ok",4000); }
  catch(e){ console.error(e); status("Kopieren geht in diesem Browser nicht. Bitte „Bild speichern“ nutzen.","err",6000); }
};
/* Drucken: das fertige Bild drucken, dann sieht der Ausdruck aus wie das PNG (css/laerm.css, @media print) */
$("lmDruck").onclick=async()=>{
  try{ const url=URL.createObjectURL(await lmBlattPng());
    let d=$("lmDruckBild"); if(!d){ d=document.createElement("img"); d.id="lmDruckBild"; document.body.appendChild(d); }
    d.onload=()=>{ window.print(); setTimeout(()=>URL.revokeObjectURL(url),60000); }; d.src=url; }
  catch(e){ console.error(e); status("Drucken nicht möglich.","err",6000); }
};
$("lmTabKopie").onclick=async()=>{
  const z=[["IO","Maschine","Messort","s_M [m]","s_I [m]","dL [dB]","L_M [dB(A)]","L_I [dB(A)]","IRW [dB(A)]","Überschreitung [dB]"].join("\t")];
  lmErgebnisse().forEach(x=>{
    x.parts.forEach(y=>z.push([x.i.name,y.a.name,y.m?.name??"",lmFmt(y.sM),lmFmt(y.sI),lmFmt(y.dL),lmFmt(y.lm),lmFmt(y.li),"",""].join("\t")));
    z.push([x.i.name,x.parts.length>1?"Summe (energetisch)":"Ergebnis","","","","","",lmFmt(x.sum),x.irw??"",lmFmt(x.ue)].join("\t"));
  });
  try{ await navigator.clipboard.writeText(z.join("\n")); status("Tabelle kopiert, z. B. in Excel einfügen.","ok",4000); }
  catch(e){ status("Kopieren nicht erlaubt.","err",4000); }
};
