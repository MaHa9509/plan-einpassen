"use strict";
/* Handy: Blatt (#side) in drei Höhen. Griff oben antippen wechselt klein → halb → ganz; Kopf ziehen: nach oben größer,
   nach unten kleiner, aus „klein“ nach unten schließt es. Die Höhe bleibt für das nächste Blatt. Für alle Modi. */
const BLATT=["klein","halb","ganz"];
let blattHoehe="halb";
const blattGriff=document.createElement("button"); blattGriff.id="blattGriff"; blattGriff.setAttribute("aria-label","Höhe des Blatts ändern");
$("sheetHead").before(blattGriff);
function blattSetzen(h){ blattHoehe=h; BLATT.forEach(x=>$("side").classList.toggle("blatt-"+x,x===h)); }
blattSetzen("halb");
blattGriff.onclick=()=>blattSetzen(BLATT[(BLATT.indexOf(blattHoehe)+1)%3]);
let blattY=null;
for(const el of [blattGriff,$("sheetHead")]){
  el.addEventListener("pointerdown",e=>{ if(!e.target.closest("#sheetClose")) blattY=e.clientY; });
  el.addEventListener("pointerup",e=>{ if(blattY===null) return; const dy=e.clientY-blattY, i=BLATT.indexOf(blattHoehe); blattY=null;
    if(Math.abs(dy)<40) return;
    e.preventDefault();
    if(dy<0) blattSetzen(BLATT[Math.min(2,i+1)]); else if(i>0) blattSetzen(BLATT[i-1]); else closeSheet(); });
}
