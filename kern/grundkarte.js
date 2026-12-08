"use strict";
/* Grundkarte für einen Modus festlegen (Lärmmessung: nur basemap.de) und beim Verlassen den vorherigen Stand wiederherstellen.
   Solange sie festliegt, sind Straßen, Bahn, Bahn-km und Flurstücke ausgeblendet und der Knopf „🗂 Karte“ ist weg. */
let grundkarteFest=null;   // vorheriger Stand {base, strassen, bahn, km, flurstuecke}
function grundkarteFestlegen(k){
  if(!grundkarteFest){
    const an=l=>!!(l&&map.hasLayer(l));
    grundkarteFest={base:currentBase,strassen:an(roadLayer),bahn:an(railLayer),km:$("kmChk").checked,flurstuecke:an(alkisLayer)};
    [roadLayer,railLayer,alkisLayer].forEach(l=>{ if(an(l)) map.removeLayer(l); });
    if(grundkarteFest.km){ map.removeLayer(KM.layer); map.attributionControl.removeAttribution(KM.attr); }
    setLayerPanel(false); map.closePopup(); document.body.classList.add("karte-fest");
  }
  setBase(k,false);
}
function grundkarteFreigeben(){
  const g=grundkarteFest; if(!g) return;
  grundkarteFest=null; document.body.classList.remove("karte-fest");
  setBase(g.base,false);
  if(g.strassen) roadLayer.addTo(map);
  if(g.bahn&&railLayer) railLayer.addTo(map);
  if(g.flurstuecke&&alkisLayer) alkisLayer.addTo(map);
  if(g.km){ KM.layer.addTo(map); map.attributionControl.addAttribution(KM.attr); kmDraw(); }
}
