"use strict";
/* Karte als Bild: gemeinsame Hilfen für die Lärmmessung (A4-Blatt) und die Karten (Ausschnitt speichern).
   Wird mit dem jeweiligen Modus geladen (dateien in modusAnmelden). */

/* Kachel für das Bild: Kopie mit CORS laden; Dienste ohne CORS fehlen im Bild (null) */
function kachelKopie(t){
  return new Promise(ok=>{
    if(t.tagName==="CANVAS"){
      try{ t.getContext("2d").getImageData(0,0,1,1); ok(t); return; }catch(e){}
      if(!t._zeichne||!t._src){ ok(null); return; }
      // an der Landesgrenze zugeschnittene Kachel (kern/laender.js): aus einer CORS-Kopie neu zeichnen
      const i=new Image(); i.crossOrigin="anonymous"; i.onerror=()=>ok(null);
      i.onload=()=>{ const cv=document.createElement("canvas"); cv.width=t.width; cv.height=t.height; t._zeichne(cv,i); ok(cv); };
      i.src=t._src; return;
    }
    const i=new Image(); i.crossOrigin="anonymous"; i.onload=()=>ok(i); i.onerror=()=>ok(null); i.src=t.src;
  });
}
/* Warten, bis die Kacheln im Ausschnitt geladen sind (höchstens 5 s) */
async function kachelnFertig(){
  const ende=Date.now()+5000;
  do await new Promise(r=>setTimeout(r,250));
  while(Date.now()<ende&&$("map").querySelector("img.leaflet-tile:not(.leaflet-tile-loaded)"));
}
/* Text in eine Breite umbrechen */
function textZeilen(c,text,breite){
  const z=[]; String(text).split("\n").forEach(line=>{ let cur="";
    line.split(" ").forEach(wd=>{ const t=cur?cur+" "+wd:wd; if(c.measureText(t).width>breite&&cur){ z.push(cur); cur=wd; } else cur=t; }); z.push(cur); });
  return z;
}
/* Nordpfeil in ein Rechteck x, y, w, h */
function nordpfeil(c,x,y,w,h){
  c.save(); c.translate(x,y); c.scale(w/22,h/40);
  c.beginPath(); c.moveTo(11,2); c.lineTo(20,34); c.lineTo(11,27); c.lineTo(2,34); c.closePath(); c.fillStyle=farbe("weiss"); c.fill(); c.strokeStyle=farbe("text"); c.lineWidth=1.4; c.stroke();
  c.beginPath(); c.moveTo(11,2); c.lineTo(11,27); c.lineTo(2,34); c.closePath(); c.fillStyle=farbe("text"); c.fill(); c.restore();
}
/* Maßstabsleiste der Karte nachzeichnen; R = Rechteck eines Elements in Bild-Koordinaten */
function massstabZeichnen(c,R){
  const sl=$("map").querySelector(".leaflet-control-scale-line"); if(!sl) return;
  const r=R(sl);
  c.fillStyle="rgba(255,255,255,.85)"; c.fillRect(r.x,r.y,r.w,r.h); c.strokeStyle=farbe("text-hinweis"); c.lineWidth=2;
  c.beginPath(); c.moveTo(r.x+1,r.y); c.lineTo(r.x+1,r.y+r.h-1); c.lineTo(r.x+r.w-1,r.y+r.h-1); c.lineTo(r.x+r.w-1,r.y); c.stroke();
  c.font="11px Arial"; c.fillStyle=farbe("text"); c.textBaseline="middle"; c.fillText(sl.textContent,r.x+5,r.y+r.h/2);
}
/* Bild drucken: ein <img> mit der ID, das css (@media print) beim Drucken allein zeigt */
async function bildDrucken(blob,id){
  const url=URL.createObjectURL(blob);
  let d=$(id); if(!d){ d=document.createElement("img"); d.id=id; document.body.appendChild(d); }
  d.onload=()=>{ window.print(); setTimeout(()=>URL.revokeObjectURL(url),60000); }; d.src=url;
}
