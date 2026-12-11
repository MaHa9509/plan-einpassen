"use strict";
/* Bahn-km-Suche: Eingabe lesen, Kilometersteine an der Strecke wählen, Stelle zwischen zwei Steinen interpolieren.
   Reine Funktionen, Tests: tests/kmsuche.test.js */

/* „6107 km 23,4“, „Strecke 6107 km 23.4“, „6107/23,4“ → {strecke:"6107", km:23.4}; „km 23,4“ → {strecke:"", km:23.4}; sonst null */
function kmEingabe(text){
  const t=String(text||"").trim().replace(/\s+/g," ");
  let m=/^(?:strecke )?(\d{4})(?: km ?| ?\/ ?| )(\d{1,4}(?:[.,]\d+)?)$/i.exec(t);
  if(m) return {strecke:m[1],km:+m[2].replace(",",".")};
  m=/^km ?(\d{1,4}(?:[.,]\d+)?)$/i.exec(t);
  return m?{strecke:"",km:+m[1].replace(",",".")}:null;
}

/* Abstand in Metern (ebene Näherung, für kurze Strecken) */
function kmAbstand(a,b){
  const kx=111320*Math.cos(a.lat*Math.PI/180);
  return Math.hypot((b.lng-a.lng)*kx,(b.lat-a.lat)*110540);
}

/* Abstand eines Punkts zu einer Linie (Liste von {lat,lng}) in Metern */
function kmAbstandLinie(p,linie){
  const kx=111320*Math.cos(p.lat*Math.PI/180), xy=q=>[(q.lng-p.lng)*kx,(q.lat-p.lat)*110540];
  let best=Infinity;
  for(let i=1;i<linie.length;i++){
    const [ax,ay]=xy(linie[i-1]), [bx,by]=xy(linie[i]), dx=bx-ax, dy=by-ay, l2=dx*dx+dy*dy;
    const t=l2?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/l2)):0;
    best=Math.min(best,Math.hypot(ax+t*dx,ay+t*dy));
  }
  return best;
}

/* Stellen zu km in den Steinen [{lat,lng,v}]: je Paar „Stein davor, Stein danach“ (höchstens 0,5 km auseinander, Lage passt
   zum km-Abstand) die Stelle dazwischen; Treffer näher als 300 m gelten als eine Stelle (Steine beidseits des Gleises).
   Ergebnis [{lat,lng,a,b}] (a, b = km der Steine), die mit den nächsten Steinen zuerst */
function kmOrte(steine,km){
  const vor=steine.filter(s=>s.v<=km&&km-s.v<=.5), nach=steine.filter(s=>s.v>=km&&s.v-km<=.5), kand=[];
  for(const a of vor) for(const b of nach){
    const d=kmAbstand(a,b), soll=(b.v-a.v)*1000;
    if(d>soll*1.5+60) continue;   // Steine gehören nicht zusammen (andere Strecke, Kilometersprung)
    const t=b.v>a.v?(km-a.v)/(b.v-a.v):0;
    kand.push({lat:a.lat+t*(b.lat-a.lat),lng:a.lng+t*(b.lng-a.lng),a:a.v,b:b.v,spanne:b.v-a.v});
  }
  kand.sort((x,y)=>x.spanne-y.spanne);
  const out=[];
  for(const k of kand) if(!out.some(o=>kmAbstand(o,k)<300)) out.push({lat:k.lat,lng:k.lng,a:k.a,b:k.b});
  return out;
}

if(typeof module!=="undefined") module.exports={kmEingabe,kmAbstand,kmAbstandLinie,kmOrte};
