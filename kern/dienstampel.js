"use strict";
/* Dienst-Ampel: Ist das amtliche Luftbild oder sind die Flurstücke des Landes in der Kartenmitte laut der letzten Prüfung
   (dienste/status.json, Action „Kartendienste prüfen“) gestört, sagt die App das einmal je Land, statt still eine Lücke zu zeigen.
   Ersatz: Esri-Luftbild (kern/laender.js); Flurstücke haben keinen Ersatz. */
const dienstGemeldet=new Set();
function dienstAmpel(){
  if(!DIENSTSTATUS) return;
  const k=landAt(map.getCenter()), c=k&&LAENDER[k], z=map.getZoom(); if(!c) return;
  const am=d=>{ const g=DIENSTSTATUS.geprueft, t=g&&new Date(g.replace(/Z$/,":00Z")); return t&&!isNaN(t)?" vom "+t.toLocaleDateString("de-DE"):""; };
  const melden=(art,text)=>{ if(dienstGemeldet.has(k+art)) return; dienstGemeldet.add(k+art); status(text,"warn",9000); };
  if(c.dop&&c.dop.gestoert&&amtlich&&map.hasLayer(amtlich)&&z>=10)
    melden("dop",`Amtliches Luftbild ${c.name} laut Prüfung${am()} gestört. Hier erscheint das Esri-Luftbild.`);
  else if(c.alkis&&c.alkis.gestoert&&alkisLayer&&map.hasLayer(alkisLayer)&&z>=14)
    melden("alkis",`Flurstücke ${c.name} laut Prüfung${am()} gestört, sie fehlen deshalb hier.`);
}
map.on("moveend",dienstAmpel);
map.on("layeradd",e=>{ if(e.layer===amtlich||e.layer===alkisLayer) dienstAmpel(); });
dienstAmpel();   // falls das Prüfergebnis schon da ist
