"use strict";
/* Welche Grundkarten und Ebenen ein Modus anbietet (karten:{grund:[…], ebenen:[…], knopf:false} in modusAnmelden).
   Ohne Angabe gibt es alles (Modus „Karten“). Die Wahl des Nutzers bleibt erhalten: Ist seine Grundkarte oder eine
   eingeschaltete Ebene im neuen Modus nicht vorgesehen, wird sie nur ausgeblendet und kommt im nächsten passenden Modus wieder. */
let kartenErlaubt=null;   // null = alles
const grundErlaubt=k=>!kartenErlaubt||kartenErlaubt.grund.includes(k);
const ebeneErlaubt=k=>!kartenErlaubt||kartenErlaubt.ebenen.includes(k);
/* Ebenen mit Schalter im Feld „Karte“: an = Schalter an und im Modus vorgesehen */
const KARTEN_EBENEN={
  strassen:{an:()=>$("roadChk").checked, zeigen(on){ if(on) roadLayer.addTo(map); else map.removeLayer(roadLayer); }},
  bahn:{an:()=>$("railChk").checked, zeigen(on){ if(railLayer){ if(on) railLayer.addTo(map); else map.removeLayer(railLayer); } }},
  km:{an:()=>$("kmChk").checked, zeigen(on){ const ac=map.attributionControl;
    if(on){ KM.layer.addTo(map); ac.addAttribution(KM.attr); kmDraw(); } else { map.removeLayer(KM.layer); ac.removeAttribution(KM.attr); } }},
  flurstuecke:{an:()=>!!alkisAn, zeigen(on){ if(alkisLayer){ if(on) alkisLayer.addTo(map); else map.removeLayer(alkisLayer); } }}
};
let alkisAn=false;   // Flurstücke eingeschaltet (Schalter), auch wenn der Modus sie gerade ausblendet
function kartenWaehlen(k){
  const vorher={}; for(const e in KARTEN_EBENEN) vorher[e]=ebeneErlaubt(e);
  if(ebeneErlaubt("flurstuecke")) alkisAn=!!(alkisLayer&&map.hasLayer(alkisLayer));
  kartenErlaubt=k?{grund:k.grund||Object.keys(FIXED).concat("amtlich","dtk","hist"),ebenen:k.ebenen||Object.keys(KARTEN_EBENEN)}:null;
  for(const e in KARTEN_EBENEN){ const jetzt=ebeneErlaubt(e);
    document.body.classList.toggle("ohne-"+e,!jetzt);
    if(jetzt!==vorher[e]&&KARTEN_EBENEN[e].an()) KARTEN_EBENEN[e].zeigen(jetzt); }
  const knopf=!(k&&k.knopf===false); document.body.classList.toggle("karte-fest",!knopf);
  if(!knopf){ setLayerPanel(false); map.closePopup(); }
  const wunsch=basePref||(amtlich?"amtlich":"esri");
  const ziel=grundErlaubt(wunsch)?wunsch:kartenErlaubt.grund.find(b=>baseEntries().some(([x,,l])=>x===b&&l));
  if(ziel&&ziel!==currentBase) setBase(ziel,false);
  $("baseGrid").innerHTML=""; fillLayerUi();   // Grundkarten-Raster neu, nur mit den vorgesehenen Karten
}
