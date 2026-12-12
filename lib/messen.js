"use strict";
/* Messen und Standpunkte (Modus Karten): Länge und Fläche aus UTM-Koordinaten (Meter, wie im GIS), Anzeige, Export.
   Reine Funktionen ohne Karte, Tests: tests/messen.test.js */

/* Länge eines Linienzugs; p = [[ost, nord], …] */
function messLaenge(p){ let s=0; for(let i=1;i<p.length;i++) s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]); return s; }
/* Fläche eines geschlossenen Vielecks (Gaußsche Trapezformel), ohne Vorzeichen */
function messFlaeche(p){ if(p.length<3) return 0; let s=0;
  for(let i=0;i<p.length;i++){ const a=p[i], b=p[(i+1)%p.length]; s+=a[0]*b[1]-b[0]*a[1]; } return Math.abs(s)/2; }

const messZahl=(x,n)=>x.toLocaleString("de-DE",{minimumFractionDigits:n,maximumFractionDigits:n});
/* „84,3 m“, „1,235 km“ */
function messLaengeText(m){ return m<1000?messZahl(m,1)+" m":messZahl(m/1000,3)+" km"; }
/* „850 m²“, ab 1 000 m² zusätzlich in ha: „12 345 m² (1,2345 ha)“ */
function messFlaecheText(m2){ const q=messZahl(Math.round(m2),0)+" m²"; return m2<1000?q:`${q} (${messZahl(m2/10000,4)} ha)`; }

/* Blickrichtung (Grad, 0 = Nord, im Uhrzeigersinn) als Text mit Himmelsrichtung */
function blickText(g){
  if(g===""||g==null||isNaN(g)) return "";
  const w=((Math.round(+g)%360)+360)%360;
  return `Blick ${w}° ${["N","NO","O","SO","S","SW","W","NW"][Math.round(w/45)%8]}`;
}
/* Export der Standpunkte; s = [{nr, name, notiz, blick, lat, lng, zeit, ost, nord, epsg}] */
const messXml=t=>String(t??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const messTitel=s=>`${s.nr}${s.name?" "+s.name:""}`;
const messBeschr=p=>[p.notiz,blickText(p.blick)].filter(Boolean).join(" · ");
function standpunkteGpx(s){
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="UBÜ Maps" xmlns="http://www.topografix.com/GPX/1/1">\n`
    +s.map(p=>`<wpt lat="${p.lat.toFixed(7)}" lon="${p.lng.toFixed(7)}"><name>${messXml(messTitel(p))}</name>`
      +(messBeschr(p)?`<desc>${messXml(messBeschr(p))}</desc>`:"")+(p.zeit?`<time>${messXml(p.zeit)}</time>`:"")+`</wpt>`).join("\n")+"\n</gpx>\n";
}
function standpunkteKml(s){
  return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Standpunkte</name>\n`
    +s.map(p=>`<Placemark><name>${messXml(messTitel(p))}</name>`+(messBeschr(p)?`<description>${messXml(messBeschr(p))}</description>`:"")
      +`<Point><coordinates>${p.lng.toFixed(7)},${p.lat.toFixed(7)}</coordinates></Point></Placemark>`).join("\n")+"\n</Document></kml>\n";
}
/* CSV für Excel (Semikolon, Dezimalkomma); UTM auf cm, Breite/Länge auf 7 Stellen */
function standpunkteCsv(s){
  const f=t=>{ const w=String(t??""); return /[;"\n]/.test(w)?`"${w.replace(/"/g,'""')}"`:w; }, k=(x,n)=>x.toFixed(n).replace(".",",");
  return "Nr;Name;Notiz;Blick (Grad);Breite;Länge;EPSG;Ost;Nord;Zeit\n"
    +s.map(p=>[p.nr,f(p.name),f(p.notiz),p.blick??"",k(p.lat,7),k(p.lng,7),p.epsg,k(p.ost,2),k(p.nord,2),p.zeit||""].join(";")).join("\n")+"\n";
}

if(typeof module!=="undefined") module.exports={messLaenge,messFlaeche,messLaengeText,messFlaecheText,standpunkteGpx,standpunkteKml,standpunkteCsv,blickText};
