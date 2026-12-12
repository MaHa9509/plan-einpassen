"use strict";
const test=require("node:test"), assert=require("node:assert");
const M=require("../lib/messen.js");

test("Länge: Summe der Teilstrecken",()=>{
  assert.strictEqual(M.messLaenge([[0,0],[3,4],[3,10]]),11);
  assert.strictEqual(M.messLaenge([[5,5]]),0);
});
test("Fläche: Rechteck, Dreieck, Umlaufsinn egal, unter drei Punkten 0",()=>{
  assert.strictEqual(M.messFlaeche([[0,0],[100,0],[100,50],[0,50]]),5000);
  assert.strictEqual(M.messFlaeche([[0,0],[0,50],[100,50],[100,0]]),5000);
  assert.strictEqual(M.messFlaeche([[0,0],[10,0],[0,10]]),50);
  assert.strictEqual(M.messFlaeche([[0,0],[10,0]]),0);
});
test("Text: m und km, m² und ha",()=>{
  assert.strictEqual(M.messLaengeText(84.34),"84,3 m");
  assert.strictEqual(M.messLaengeText(1234.5),"1,235 km");
  assert.strictEqual(M.messFlaecheText(850.4),"850 m²");
  assert.strictEqual(M.messFlaecheText(12345),"12.345 m² (1,2345 ha)");
});
const S=[{nr:1,name:"Fund <A>",notiz:"Zauneidechse; adult",lat:48.1372,lng:11.5756,zeit:"2026-12-09T10:00:00Z",ost:691607.123,nord:5334759.456,epsg:25832},
  {nr:2,name:"",notiz:"",lat:48.2,lng:11.6,ost:1,nord:2,epsg:25832}];
test("GPX und KML: Wegpunkte, Sonderzeichen maskiert, KML in Länge,Breite",()=>{
  const g=M.standpunkteGpx(S);
  assert.match(g,/<wpt lat="48.1372000" lon="11.5756000"><name>1 Fund &lt;A&gt;<\/name><desc>Zauneidechse; adult<\/desc><time>2026-12-09T10:00:00Z<\/time><\/wpt>/);
  assert.match(g,/<wpt lat="48.2000000" lon="11.6000000"><name>2<\/name><\/wpt>/);
  assert.match(M.standpunkteKml(S),/<coordinates>11.5756000,48.1372000<\/coordinates>/);
});
test("CSV: Semikolon, Dezimalkomma, Feld mit Semikolon in Anführungszeichen",()=>{
  const z=M.standpunkteCsv(S).split("\n");
  assert.strictEqual(z[0],"Nr;Name;Notiz;Blick (Grad);Breite;Länge;EPSG;Ost;Nord;Zeit");
  assert.strictEqual(z[1],'1;Fund <A>;"Zauneidechse; adult";;48,1372000;11,5756000;25832;691607,12;5334759,46;2026-12-09T10:00:00Z');
});
test("Blickrichtung: Grad mit Himmelsrichtung, in GPX-Beschreibung und CSV",()=>{
  assert.strictEqual(M.blickText(0),"Blick 0° N");
  assert.strictEqual(M.blickText(44),"Blick 44° NO");
  assert.strictEqual(M.blickText(359.6),"Blick 0° N");
  assert.strictEqual(M.blickText(""),"");
  const s=[{...S[0],blick:225}];
  assert.match(M.standpunkteGpx(s),/<desc>Zauneidechse; adult · Blick 225° SW<\/desc>/);
  assert.match(M.standpunkteCsv(s).split("\n")[1],/adult";225;48,1372000/);
});
