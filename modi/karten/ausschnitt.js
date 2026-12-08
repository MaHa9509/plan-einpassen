"use strict";
/* Karten: Ausschnitt wie am Bildschirm als Bild (PNG) oder Ausdruck.
   Kopf mit Titel und Datum, Karte mit allen Ebenen (Dienste ohne CORS fehlen), Maßstab, Nordpfeil,
   Legende der eingeschalteten Gebiete mit Rechtsgrundlage, Quellen. Hilfen in kern/bild.js. */
const kaAus=document.createElement("section");
kaAus.className="lsek"; kaAus.dataset.k="sichern";
kaAus.innerHTML=`<h2>Ausschnitt speichern</h2>
  <div class="lbl">Titel (z. B. Projekt und Ort)</div><input type="text" id="kaTitel" placeholder="Titel">
  <button id="kaPng">Bild speichern (PNG)</button>
  <div class="row"><button class="sec" id="kaDruck">Drucken / PDF</button></div>
  <div class="hint">Wie am Bildschirm, mit Legende der eingeschalteten Gebiete und Quellen. Dienste, die keine Kopie erlauben, fehlen im Bild.</div>`;
kaSeite.appendChild(kaAus);
try{ $("kaTitel").value=localStorage.getItem("ubue_ka_titel")||""; }catch(e){}
$("kaTitel").addEventListener("input",()=>{ try{ localStorage.setItem("ubue_ka_titel",$("kaTitel").value); }catch(e){} });

const KA_KOPF=44, KA_RAND=12;
/* Legende: eingeschaltete Gebiete mit Legendenbild (falls der Dienst eine Kopie erlaubt) */
async function kaLegende(){
  const ks=typeof schutzAktiv==="function"?schutzAktiv():[];
  return Promise.all(ks.map(async k=>{
    const img=$("schutzAbschnitt").querySelector(`input[data-schutz="${k.id}"]`)?.closest("label").querySelector("img.schutzLeg");
    return {k,bild:img&&img.complete&&img.naturalWidth?await kachelKopie(img):null};
  }));
}
/* Quellen aus der Quellenangabe der Karte, ohne „Leaflet“ */
const kaQuellen=()=>($("map").querySelector(".leaflet-control-attribution")?.textContent||"").replace(/^\s*Leaflet\s*\|?\s*/,"").replace(/^[©\s]+$/,"").trim();

async function kaBild(){
  await kachelnFertig();
  const kr=$("map").getBoundingClientRect(), W=Math.round(kr.width), H=Math.round(kr.height);
  const R=el=>{ const r=el.getBoundingClientRect(); return {x:r.left-kr.left,y:r.top-kr.top+KA_KOPF,w:r.width,h:r.height}; };
  const zIdx=el=>+getComputedStyle(el).zIndex||0;
  const kacheln=[...$("map").querySelectorAll(".leaflet-tile-loaded")].map((t,i)=>{ const l=t.closest(".leaflet-layer")||t;
    return {t,i,r:R(t),o:+getComputedStyle(l).opacity,z:zIdx(t.closest(".leaflet-pane"))*1000+zIdx(l)}; }).sort((a,b)=>a.z-b.z||a.i-b.i);
  const quelleVon=new Map();   // Kachel → Quellenangabe ihrer Ebene, um fehlende Ebenen zu benennen
  map.eachLayer(l=>{ if(l._tiles) for(const t of Object.values(l._tiles)) quelleVon.set(t.el,(l.getAttribution&&l.getAttribution()||"").replace(/<[^>]*>/g,"")); });
  const bilder=await Promise.all(kacheln.map(k=>kachelKopie(k.t)));
  const fehlen=[...new Set(kacheln.filter((k,i)=>!bilder[i]).map(k=>quelleVon.get(k.t)||"eine Ebene"))].join(", ");
  const leg=await kaLegende(), quellen=kaQuellen();
  // Fußhöhe vorab messen
  const mc=document.createElement("canvas").getContext("2d"), sp=W>640?2:1, bs=(W-2*KA_RAND)/sp;
  mc.font="12px Arial";
  const legZ=Math.ceil(leg.length/sp), qz=textZeilen(mc,"Quellen: "+(quellen||"–")+(fehlen?" · Nicht ins Bild übernommen (Dienst erlaubt keine Kopie): "+fehlen+".":""),W-2*KA_RAND);
  const hinweis=leg.length?textZeilen(mc,"Schutzgebiete nur zur Orientierung, maßgeblich sind die Verordnungen und die Daten der Länder.",W-2*KA_RAND):[];
  const F=KA_RAND+(leg.length?18+legZ*34:0)+(qz.length+hinweis.length)*15+KA_RAND;
  const cv=document.createElement("canvas"); cv.width=W*2; cv.height=(KA_KOPF+H+F)*2;
  const c=cv.getContext("2d"); c.scale(2,2); c.fillStyle=farbe("weiss"); c.fillRect(0,0,W,KA_KOPF+H+F); c.textBaseline="middle";
  // Kopf
  c.fillStyle=farbe("text"); c.font="600 16px Arial"; c.fillText($("kaTitel").value.trim()||"Kartenausschnitt",KA_RAND,KA_KOPF/2);
  const datum="UBÜ Maps · "+new Date().toLocaleDateString("de-DE"); c.font="12px Arial"; c.fillStyle=farbe("text-hinweis");
  c.fillText(datum,W-KA_RAND-c.measureText(datum).width,KA_KOPF/2);
  // Karte
  c.save(); c.beginPath(); c.rect(0,KA_KOPF,W,H); c.clip(); c.fillStyle=farbe("linie"); c.fillRect(0,KA_KOPF,W,H);
  kacheln.forEach((k,i)=>{ if(bilder[i]){ c.globalAlpha=k.o; c.drawImage(bilder[i],k.r.x,k.r.y,k.r.w,k.r.h); } }); c.globalAlpha=1;
  for(const v of $("map").querySelectorAll(".leaflet-overlay-pane canvas")){ const b=await kachelKopie(v), r=R(v); if(b) c.drawImage(b,r.x,r.y,r.w,r.h); }
  $("map").querySelectorAll(".kmlab").forEach(el=>{ const r=R(el); if(r.x>W||r.y>KA_KOPF+H||r.x+r.w<0||r.y+r.h<KA_KOPF) return;
    c.fillStyle=el.classList.contains("full")?farbe("marke-km"):"rgba(255,255,255,.9)"; c.fillRect(r.x,r.y,r.w,r.h);
    c.fillStyle=farbe("text"); c.font="600 11px Arial"; c.fillText(el.textContent,r.x+3,r.y+r.h/2); });
  massstabZeichnen(c,R);
  c.fillStyle="rgba(255,255,255,.85)"; c.fillRect(W-40,KA_KOPF+10,30,50); nordpfeil(c,W-36,KA_KOPF+15,22,40);
  c.restore();
  c.strokeStyle=farbe("text-hinweis"); c.lineWidth=1; c.strokeRect(0.5,KA_KOPF+0.5,W-1,H-1);
  // Legende und Quellen
  let y=KA_KOPF+H+KA_RAND;
  if(leg.length){ c.fillStyle=farbe("text"); c.font="600 13px Arial"; c.fillText("Schutzgebiete und Restriktionen",KA_RAND,y+7); y+=18;
    leg.forEach(({k,bild},i)=>{ const x=KA_RAND+(i%sp)*bs, yy=y+Math.floor(i/sp)*34;
      if(bild) c.drawImage(bild,0,0,Math.min(bild.width,24),Math.min(bild.height,16),x,yy+2,24,16);
      else { c.fillStyle=farbe("info-hell"); c.fillRect(x,yy+2,24,16); }
      c.strokeStyle=farbe("rand-feld"); c.strokeRect(x+.5,yy+2.5,23,15);
      c.fillStyle=farbe("text"); c.font="12px Arial"; c.fillText(textZeilen(c,k.name,bs-40)[0],x+32,yy+8);
      c.fillStyle=farbe("text-hinweis"); c.font="11px Arial"; c.fillText(textZeilen(c,k.recht,bs-40)[0],x+32,yy+23); });
    y+=legZ*34; }
  c.font="12px Arial"; c.fillStyle=farbe("text");
  qz.concat(hinweis).forEach((z,i)=>c.fillText(z,KA_RAND,y+7+i*15));
  return {cv,fehlen};
}

async function kaPngBlob(){
  if(isMob()) closeSheet();
  const {cv,fehlen}=await kaBild();
  if(fehlen) status("Nicht im Bild, weil der Dienst keine Kopie erlaubt: "+fehlen+".","warn",7000);
  return new Promise((ok,fehler)=>cv.toBlob(b=>b?ok(b):fehler(new Error("leer")),"image/png"));
}
const kaName=()=>"Kartenausschnitt_"+($("kaTitel").value.trim().replace(/[äöüÄÖÜß]/g,u=>({ä:"ae",ö:"oe",ü:"ue",Ä:"Ae",Ö:"Oe",Ü:"Ue",ß:"ss"}[u]))
  .replace(/[^\w-]+/g,"_").slice(0,40)||"UBUE")+"_"+new Date().toISOString().slice(0,10)+".png";   // Dateiname ohne Umlaute
$("kaPng").onclick=async()=>{ try{ download(await kaPngBlob(),kaName()); }catch(e){ console.error(e); status("Bild erstellen nicht möglich. Kurz warten und noch einmal versuchen.","err",6000); } };
$("kaDruck").onclick=async()=>{ try{ await bildDrucken(await kaPngBlob(),"kaDruckBild"); }catch(e){ console.error(e); status("Drucken nicht möglich. „Bild speichern (PNG)“ nutzen und das Bild drucken.","err",6000); } };
