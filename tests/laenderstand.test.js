"use strict";
const test=require("node:test"), assert=require("node:assert");
const S=require("../lib/laenderstand.js");

const LAENDER={
  BY:{name:"Bayern",q:"© BVV",dop:{url:"https://geoservices.bayern.de/dop",layers:"a"},alkis:{url:"https://geoservices.bayern.de/alkis",layers:"b"}},
  BW:{name:"Baden-Württemberg",q:"© LGL",dop:{url:"https://owsproxy.lgl-bw.de/x",layers:"c"},alkis:null}
};
const SL={arten:{wsg:{name:"Wasserschutzgebiete (Länder)",kurz:"WSG",recht:"§§ 51–53 WHG"},uesg:{name:"Überschwemmungsgebiete (Länder)",kurz:"ÜSG",recht:"§ 76 WHG"},
    biotope:{name:"Geschützte Biotope (Länder)",kurz:"Biotope",recht:"§ 30 BNatSchG"},bodendenkmal:{name:"Bodendenkmale (Länder)",kurz:"Bodendenkm.",recht:"DSchG"}},
  bund:{wsg:{url:"https://bafg/wsg",layers:"1",quelle:"BfG, WSG"},uesg:{url:"https://bafg/am",layers:"",quelle:"BfG, ÜSG"}},
  laender:{BY:{wsg:{url:"https://lfu.bayern.de/wsg",layers:""},uesg:{url:"https://lfu.bayern.de/uesg",layers:"f"},biotope:{url:"https://lfu/b",layers:"",nur_bericht:true}},
           BW:{wsg:null,uesg:{url:"https://lubw/uesg",layers:"x"},biotope:null}}};
const STATUS={laender:{BW:{dop:{ok:false,meldung:"LayerNotDefined"}},BY:{dop:{ok:true},alkis:{ok:true}}},
  schutz:{laender:{_bund:{wsg:{ok:true,layers:"1,0"},uesg:{ok:true,layers:"AM"}},BY:{wsg:{ok:true,layers:"twsg"}},BW:{uesg:{ok:false,meldung:"refused"}}},
    kategorien:{nsg:{ok:false,meldung:"Wartung"},ffh:{ok:true}}}};

test("Länder nach Namen sortiert, Luftbild gestört = Ersatz (Esri), fehlende Flurstücke = keins",()=>{
  const z=S.laenderStand(LAENDER,SL,STATUS);
  assert.deepStrictEqual(z.map(r=>r.k),["BW","BY"]);
  assert.strictEqual(z[0].zellen.dop.s,"ersatz"); assert.strictEqual(z[0].zellen.dop.meldung,"LayerNotDefined");
  assert.strictEqual(z[0].zellen.alkis.s,"keins"); assert.strictEqual(z[1].zellen.alkis.s,"ok");
});
test("Schutzgebiete: Landesdienst, Ebene aus der Prüfung, Bundes-Ersatz, ungeklärte Ebene",()=>{
  const [bw,by]=S.laenderStand(LAENDER,SL,STATUS);
  assert.strictEqual(by.zellen.wsg.s,"ok");                // Ebene von der Action gefunden
  assert.strictEqual(by.zellen.uesg.s,"ok");               // Ebene eingetragen, nicht geprüft
  assert.strictEqual(by.zellen.biotope.s,"keins");         // nur_bericht, kein Bundes-Ersatz
  assert.match(by.zellen.biotope.text,/ungeklärt/);
  assert.strictEqual(bw.zellen.wsg.s,"ersatz");            // kein Landesdienst → BfG
  assert.strictEqual(bw.zellen.uesg.s,"ersatz"); assert.strictEqual(bw.zellen.uesg.meldung,"refused");
  assert.strictEqual(bw.zellen.wsg.recht,"§§ 51–53 WHG");
});
test("Ohne Bundes-Ersatz und gestörtem Landesdienst = gestört; ohne Prüfergebnis = ok",()=>{
  const sl={...SL,bund:{}};
  assert.strictEqual(S.laenderStand(LAENDER,sl,STATUS)[0].zellen.uesg.s,"gestoert");
  const z=S.laenderStand(LAENDER,SL,null);
  assert.strictEqual(z[0].zellen.dop.s,"ok"); assert.match(z[0].zellen.dop.text,/noch nicht geprüft/);
});
test("Bundesweit: teils gestört, Bahn-km immer dabei, Text zum Kopieren",()=>{
  const sd={dienste:{bfn:{url:"u",quelle:"Bundesamt für Naturschutz (BfN), Schutzgebiete"},laender:{url:null,quelle:"x"}},
    kategorien:[{id:"nsg",dienst:"bfn",name:"NSG"},{id:"ffh",dienst:"bfn",name:"FFH"},{id:"l_wsg",dienst:"laender",name:"WSG"}]};
  const b=S.bundStand(sd,STATUS);
  assert.strictEqual(b.length,2); assert.strictEqual(b[0].name,"BfN – Schutzgebiete"); assert.strictEqual(b[0].s,"teils");
  assert.strictEqual(b[0].meldung,"Wartung"); assert.match(b[1].name,/Bahnkilometer/);
  const t=S.standText(S.laenderStand(LAENDER,SL,STATUS),b,"08.12.2026",S.lsSpalten(SL));
  assert.match(t,/Baden-Württemberg: Luftbild Ersatz, Flurst\. –, WSG Ersatz/);
  assert.match(t,/Bundesweit – BfN – Schutzgebiete: teils gestört/);
});
test("Spalten aus den Arten, neue Art ohne Dienst und ohne Bundes-Ersatz = keins",()=>{
  assert.deepStrictEqual(S.lsSpalten(SL).map(s=>s[1]),["Luftbild","Flurst.","WSG","ÜSG","Biotope","Bodendenkm."]);
  assert.strictEqual(S.lsSpalten(SL)[5][2],"Bodendenkmale");
  const z=S.laenderStand(LAENDER,SL,STATUS)[1].zellen.bodendenkmal;
  assert.strictEqual(z.s,"keins"); assert.match(z.text,/Kein Landesdienst/);
});
