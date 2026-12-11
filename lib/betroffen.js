"use strict";
/* Betroffenheit einer Fläche (Modus Karten): wertet das Kartenbild eines Schutzgebiets-Dienstes über Fläche und Puffer aus.
   Reine Funktionen, Tests: tests/betroffen.test.js. Abfrage und Ablauf: modi/karten/betroffen.js */

/* Liegt der Punkt im Vieleck? poly = [[x, y], …] (gerade-ungerade-Regel) */
function btInnen(x,y,poly){
  let drin=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){ const [xi,yi]=poly[i], [xj,yj]=poly[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi) drin=!drin; }
  return drin;
}
/* Kürzester Abstand des Punkts zum Rand des Vielecks */
function btRand(x,y,poly){
  let m=Infinity;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){ const [ax,ay]=poly[j], [bx,by]=poly[i], dx=bx-ax, dy=by-ay, l=dx*dx+dy*dy;
    const t=l?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/l)):0; m=Math.min(m,Math.hypot(x-ax-t*dx,y-ay-t*dy)); }
  return m;
}

/* Bild auswerten. alpha(i) = Deckkraft 0–255 des Bildpunkts i (Zeile für Zeile), w × h Bildpunkte,
   poly = Fläche in Bildpunkten, puffer in Bildpunkten.
   Farbig = Deckkraft ab 32. Im Baufeld zählt ein Bildpunkt erst ab 1,5 Bildpunkten Abstand zum Rand (Randlinien des Nachbargebiets).
   Ergebnis: {drin: bis zu 5 Stellen [x, y] im Baufeld, verteilt über die Fläche; naechst: {x, y, d} nächster farbiger Punkt im Puffer oder null;
   undurchsichtig: true, wenn fast das ganze Bild deckt (Dienst liefert kein durchsichtiges Bild, dann nicht auswertbar)} */
function btBild(alpha,w,h,poly,puffer){
  const drin=[], felder=new Set(); let naechst=null, voll=0;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const a=alpha(y*w+x); if(a>=250) voll++;
    if(a<32) continue;
    const px=x+.5, py=y+.5, d=btRand(px,py,poly), innen=btInnen(px,py,poly);
    if(innen&&d>1.5){ const f=(x>>6)+"_"+(y>>6); if(drin.length<5&&!felder.has(f)){ felder.add(f); drin.push([px,py]); } continue; }
    const ab=innen?0:d;
    if(ab<=puffer&&(!naechst||ab<naechst.d)) naechst={x:px,y:py,d:ab};
  }
  return {drin,naechst,undurchsichtig:voll>.98*w*h};
}

/* Abstand für den Bericht: auf 5 m aufgerundet, unter 5 m „angrenzend“ */
function btAbstandText(m){ return m<5?"angrenzend":`ca. ${Math.ceil(m/5)*5} m entfernt`; }

if(typeof module!=="undefined") module.exports={btInnen,btRand,btBild,btAbstandText};
