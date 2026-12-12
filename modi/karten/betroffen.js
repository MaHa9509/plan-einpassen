"use strict";
/* Karten: Betroffenheit einer gemessenen Fläche (Knopf in der Messleiste, modi/karten/messen.js). Lädt je Kategorie ein Kartenbild
   (WMS GetMap, längere Seite 512 Bildpunkte) über Fläche und Puffer und wertet es aus (lib/betroffen.js): im Baufeld, im Puffer mit
   Abstand oder frei. Namen holt die Klick-Abfrage (schutzAbfrage) an den gefundenen Stellen. Ergebnis im Steckbrief-Fenster.
   Länder-Kategorien: Dienst des Landes in der Flächenmitte. Gibt ein Dienst sein Bild nicht frei: nicht geprüft. */
const BT_PX=512;

/* Bild einer Kategorie über dem Rahmen holen und auswerten; ll = Ecken der Fläche, puffer in m */
async function btKategorie(k,ll,puffer,mitte){
  const d=k.dienst==="laender"?schutzLaenderZiel(k.art,mitte):{...SD.dienste[k.dienst],url:schutzUrl(k.dienst),layers:k.layers};
  if(!d) return {k,ohneDienst:true,gebiete:[]};
  const quelle=d.quelle||SD.dienste[k.dienst].quelle, geo=d.crs==="EPSG:4326", v=d.version||"1.3.0", kos=Math.cos(mitte.lat*Math.PI/180);
  /* Koordinaten des Dienstes und Meter je Einheit in x und y */
  const nach=p=>{ if(geo) return [p.lng,p.lat]; const q=map.options.crs.project(p); return [q.x,q.y]; };
  const zurueck=(x,y)=>geo?L.latLng(y,x):map.options.crs.unproject(L.point(x,y));
  const fx=geo?111320*kos:kos, fy=geo?111320:kos, xy=ll.map(nach);
  const rand=puffer+20, x0=Math.min(...xy.map(p=>p[0]))-rand/fx, x1=Math.max(...xy.map(p=>p[0]))+rand/fx,
    y0=Math.min(...xy.map(p=>p[1]))-rand/fy, y1=Math.max(...xy.map(p=>p[1]))+rand/fy;
  const mPx=Math.max((x1-x0)*fx,(y1-y0)*fy)/BT_PX, w=Math.round((x1-x0)*fx/mPx), h=Math.round((y1-y0)*fy/mPx);
  const p={SERVICE:"WMS",REQUEST:"GetMap",VERSION:v,LAYERS:d.layers,STYLES:"",FORMAT:"image/png",TRANSPARENT:"TRUE",WIDTH:w,HEIGHT:h,
    BBOX:(geo&&v>="1.3"?[y0,x0,y1,x1]:[x0,y0,x1,y1]).join(",")};
  p[v>="1.3"?"CRS":"SRS"]=geo?"EPSG:4326":"EPSG:3857";
  let alpha;
  try{ const r=await fetch(d.url+(d.url.includes("?")?"&":"?")+Object.entries(p).map(([a,b])=>a+"="+encodeURIComponent(b)).join("&"));
    if(!r.ok||!/^image\//.test(r.headers.get("content-type")||"")) throw new Error(r.status);
    const bild=await createImageBitmap(await r.blob()), c=document.createElement("canvas"); c.width=w; c.height=h;
    const g=c.getContext("2d"); g.drawImage(bild,0,0,w,h); alpha=g.getImageData(0,0,w,h).data; }
  catch(x){ return {k,quelle,fehler:true,gebiete:[]}; }
  const px=([x,y])=>[(x-x0)*fx/mPx,(y1-y)*fy/mPx];
  const e=btBild(i=>alpha[4*i+3],w,h,xy.map(px),puffer/mPx);
  if(e.undurchsichtig) return {k,quelle,fehler:true,gebiete:[]};
  const stellen=e.drin.length?e.drin:e.naechst?[[e.naechst.x,e.naechst.y]]:[];
  const antw=await Promise.all(stellen.map(([a,b])=>schutzAbfrage(k,zurueck(x0+a*mPx/fx,y1-b*mPx/fy),16)));
  return {k,quelle,flaeche:true,gebiete:antw.flatMap(r=>r.gebiete),lage:e.drin.length?"baufeld":e.naechst?"puffer":"",
    abstand:e.naechst&&btAbstandText(e.naechst.d*mPx),mPx};
}

/* Alle Kategorien prüfen und im Steckbrief-Fenster zeigen; punkte = Ecken (L.LatLng), puffer in m, flaecheText für den Kopf */
async function betroffenheitPruefen(punkte,puffer,flaecheText){
  status("Betroffenheit wird geprüft, alle Kategorien werden abgefragt …","info");
  const mitte=L.latLngBounds(punkte).getCenter();
  const erg=await Promise.all(SD.kategorien.map(schutzKat).map(k=>k.gestoert?{k,gestoert:true,gebiete:[]}:btKategorie(k,punkte,puffer,mitte)));
  const raster=Math.max(1,Math.round(Math.max(0,...erg.map(r=>r.mPx||0))));
  const s=sbStelle(mitte);
  sbAnzeigen({stelle:`Baufeld ${flaecheText}, Puffer ${puffer} m; Mitte ${s.stelle}`,land:s.land,bauzeiten:s.bauzeiten,
    hinweis:`Geprüft im Kartenbild, Raster ca. ${raster} m: Kleinere Flächen und Abstände können fehlen. Länder-Kategorien: Dienst des Landes in der Flächenmitte.`},erg);
}
