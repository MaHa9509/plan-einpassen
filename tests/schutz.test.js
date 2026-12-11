"use strict";
const test=require("node:test"), assert=require("node:assert");
const S=require("../lib/schutz.js");

test("GetFeatureInfo 1.3.0: Mitte des 101-px-Fensters, EPSG:3857, I/J",()=>{
  const u=new URL(S.schutzInfoUrl("https://x.de/wms","Naturschutzgebiete",1000,2000,2,"application/json"));
  const p=Object.fromEntries(u.searchParams);
  assert.strictEqual(p.REQUEST,"GetFeatureInfo"); assert.strictEqual(p.CRS,"EPSG:3857"); assert.strictEqual(p.I,"50");
  assert.strictEqual(p.BBOX,"900,1900,1100,2100"); assert.strictEqual(p.QUERY_LAYERS,"Naturschutzgebiete"); assert.strictEqual(p.INFO_FORMAT,"application/json");
});
test("GetFeatureInfo 1.1.1: SRS und X/Y, vorhandenes ? in der Adresse",()=>{
  const u=S.schutzInfoUrl("https://x.de/wms?map=a","L",0,0,1,"text/plain","1.1.1");
  assert.ok(u.startsWith("https://x.de/wms?map=a&")); assert.ok(u.includes("SRS=EPSG%3A3857")); assert.ok(u.includes("X=50"));
});
test("GetFeatureInfo EPSG:4326 (1.3.0): Breite zuerst, Breitenausdehnung mit cos",()=>{
  const p=Object.fromEntries(new URL(S.schutzInfoUrl("https://x.de/wms","L",13,60,0.001,"text/xml","1.3.0","EPSG:4326")).searchParams);
  assert.strictEqual(p.CRS,"EPSG:4326");
  const b=p.BBOX.split(",").map(Number);   // 50 px × 0,001° = 0,05° Länge, × cos 60° = 0,025° Breite
  [59.975,12.95,60.025,13.05].forEach((w,i)=>assert.ok(Math.abs(b[i]-w)<1e-9,p.BBOX));
});
test("Lesen: GeoJSON",()=>{
  const f=S.schutzInfoLesen('{"type":"FeatureCollection","features":[{"properties":{"NAME":"Lüneburger Heide","CODE":"DE 2725-301"}}]}');
  assert.deepStrictEqual(f,[{NAME:"Lüneburger Heide",CODE:"DE 2725-301"}]);
});
test("Lesen: GML (MapServer) mit zwei Gebieten",()=>{
  const x=`<?xml version="1.0"?><msGMLOutput><Naturschutzgebiete_layer>
    <Naturschutzgebiete_feature><gml:boundedBy><gml:Box><gml:coordinates>1,2 3,4</gml:coordinates></gml:Box></gml:boundedBy>
    <NAME>Heide A</NAME><KENNUNG>NSG LÜ 1</KENNUNG></Naturschutzgebiete_feature>
    <Naturschutzgebiete_feature><NAME>Heide B</NAME><KENNUNG>NSG LÜ 2</KENNUNG></Naturschutzgebiete_feature>
    </Naturschutzgebiete_layer></msGMLOutput>`;
  assert.deepStrictEqual(S.schutzInfoLesen(x),[{NAME:"Heide A",KENNUNG:"NSG LÜ 1"},{NAME:"Heide B",KENNUNG:"NSG LÜ 2"}]);
});
test("Lesen: Text und Fehlermeldung",()=>{
  assert.deepStrictEqual(S.schutzInfoLesen("Layer 'NSG'\n  Feature 1:\n    NAME = 'Moor'\n    CODE = '42'\n"),[{NAME:"Moor",CODE:"42"}]);
  assert.deepStrictEqual(S.schutzInfoLesen('<ServiceExceptionReport><ServiceException>x</ServiceException></ServiceExceptionReport>'),[]);
  assert.deepStrictEqual(S.schutzInfoLesen(""),[]);
});
test("Name und Kennung",()=>{
  assert.deepStrictEqual(S.schutzName({NAME:"Moor",SITECODE:"DE 1"}),{name:"Moor",kennung:"DE 1",zone:""});
  assert.deepStrictEqual(S.schutzName({GEBIETSNAME_LANG:"X"}),{name:"X",kennung:"",zone:""});
  assert.deepStrictEqual(S.schutzName({FLAECHE:"3"}),{name:"",kennung:"",zone:""});
});
test("Wasserschutzzone: Feld finden, Zonen-Name nicht als Gebietsname",()=>{
  assert.deepStrictEqual(S.schutzName({WSG_NAME:"Musterbrunnen",ZONE:"2",GEBIETSNUMMER:"2150771300"}),{name:"Musterbrunnen",kennung:"2150771300",zone:"Zone II"});
  assert.deepStrictEqual(S.schutzName({ZONENNAME:"III A",BEZEICHNUNG:"WSG Talsperre"}),{name:"WSG Talsperre",kennung:"",zone:"Zone IIIA"});
});
test("Wasserschutzzone einheitlich schreiben",()=>{
  for(const [v,z] of [["1","Zone I"],["II","Zone II"],["iii","Zone III"],["3a","Zone IIIA"],["Zone II","Zone II"],["Schutzzone IIIB","Zone IIIB"],
    ["Zone III A","Zone IIIA"],["weitere Schutzzone","weitere Schutzzone"],["Fassungsbereich","Fassungsbereich"],["Z2","Zone Z2"],["",""]]) assert.strictEqual(S.schutzZone(v),z,v);
});
test("Alle Angaben: technische Felder weg, Namen lesbar, Datum, Link",()=>{
  const f=S.schutzFelder({OBJECTID:"7","SHAPE.AREA":"123",GEBIETSNAME:"Moor",Verordnung_Datum:"2001-05-03T00:00:00Z",LINK:"https://x.de/vo.pdf",BEMERKUNG:"Null",Flaeche_ha:"12,5"});
  assert.deepStrictEqual(f,[["Gebietsname","Moor",false],["Verordnung Datum","03.05.2001",false],["Link","https://x.de/vo.pdf",true],["Fläche ha","12,5",false]]);
});
test("Alle Angaben: Umlaute in bekannten Feldnamen, sonst unverändert",()=>{
  assert.deepStrictEqual(S.schutzFelder({ZUSTAENDIGE_BEHOERDE:"a",QUELLE:"b",Gueltig_ab:"c"}).map(z=>z[0]),["Zuständige behörde","Quelle","Gültig ab"]);
});
test("Lesen: leeres GML (gml:null) und HTML-Seite ergeben kein Gebiet",()=>{
  assert.deepStrictEqual(S.schutzInfoLesen('<wfs:FeatureCollection><gml:boundedBy><gml:null>unknown</gml:null></gml:boundedBy></wfs:FeatureCollection>'),[]);
  assert.deepStrictEqual(S.schutzInfoLesen('<!DOCTYPE html><html><head><title>Info</title></head><body><p>Keine Daten</p></body></html>'),[]);
  assert.deepStrictEqual(S.schutzInfoLesen('<html><title>x</title></html>'),[]);
});
test("Wasserschutzzone: Bedeutung nach DVGW W 101",()=>{
  for(const [z,b] of [["Zone I","Fassungsbereich"],["Zone II","engere Schutzzone"],["Zone III","weitere Schutzzone"],["Zone IIIA","weitere Schutzzone"],["Zone IIIB","weitere Schutzzone"],["Fassungsbereich",""],["",""]])
    assert.strictEqual(S.schutzZoneBedeutung(z),b,z);
});
test("Wasserschutzgebiet: Stand, Verordnung, Datum, Link, Behörde aus den Feldern",()=>{
  assert.deepStrictEqual(S.schutzWsg({WSG_NAME:"Donauried",ZONE:"IIIA",STATUS:"festgesetzt",VO_DATUM:"1997-06-12",VO_LINK:"https://x.de/vo.pdf",INFO:"https://x.de/",BEHOERDE:"LRA Alb-Donau-Kreis"}),
    {stand:"festgesetzt",datum:"12.06.1997",link:"https://x.de/vo.pdf",behoerde:"LRA Alb-Donau-Kreis"});
  assert.deepStrictEqual(S.schutzWsg({NAME:"X",RECHTSGRUNDLAGE:"VO vom 3.5.2001, StAnz 12",ZUSTAENDIGE_BEHOERDE:"Kreis Y"}),{verordnung:"VO vom 3.5.2001, StAnz 12",behoerde:"Kreis Y"});
  assert.deepStrictEqual(S.schutzWsg({NAME:"X",ART:"geplant"}),{stand:"geplant"});
  assert.deepStrictEqual(S.schutzWsg({NAME:"X",ZONE:"II"}),{});
});
test("Wasserschutzgebiet: echte Felder aus BW und NW (Prüfbericht 2026-12-09)",()=>{
  const bw={WSG_ZONE_NR:"4150044300",WSG_NR_AMT:"415203",WSG_NR:"4150000000044",KLASSE:"4",STATUS:"festgesetzt",RVO:"2003-05-05",DST:"Landratsamt Reutlingen",WSG:"Gutsbezirk",ZONE:"Zone III und IIIA"};
  assert.deepStrictEqual(S.schutzName(bw),{name:"Gutsbezirk",kennung:"4150000000044",zone:"Zone III und IIIA"});
  assert.strictEqual(S.schutzZoneBedeutung("Zone III und IIIA"),"weitere Schutzzone");
  assert.deepStrictEqual(S.schutzWsg(bw),{stand:"festgesetzt",datum:"05.05.2003",behoerde:"Landratsamt Reutlingen"});
  const nw={zone:"3A",zone_roemisch:"III A",gebiet:"411603",name:"Bielefeld-Ummeln",status:"F",typ:"G",datum_verordnung:"29.7.1976",gueltig_seit:"29.7.1976",gueltig_bis:"31.12.9999",zustaendig:"BR7",datenpflege:"BR7",aktual_dat:"11.12.2018"};
  assert.strictEqual(S.schutzName(nw).zone,"Zone IIIA");
  assert.deepStrictEqual(S.schutzWsg(nw),{stand:"festgesetzt",datum:"29.7.1976",behoerde:"BR7"});
});
test("Lesen: ArcGIS-XML mit Feldern als Merkmalen (ein Gebiet je FIELDS)",()=>{
  const x=`<?xml version="1.0" encoding="UTF-8"?><FeatureInfoResponse xmlns:esri_wms="http://www.esri.com/wms" xmlns="http://www.esri.com/wms">
<FIELDS OBJECTID="12" WSG_NAME="Wasserschutzgebiet &quot;Am Brunnen&quot;" ZONE="II" BEMERKUNG=""></FIELDS>
<FIELDS OBJECTID="13" WSG_NAME="Tal &amp; Aue" ZONE="IIIA" Zuständige_Behörde="WWA"/></FeatureInfoResponse>`;
  assert.deepStrictEqual(S.schutzInfoLesen(x),[{OBJECTID:"12",WSG_NAME:'Wasserschutzgebiet "Am Brunnen"',ZONE:"II"},{OBJECTID:"13",WSG_NAME:"Tal & Aue",ZONE:"IIIA","Zuständige_Behörde":"WWA"}]);
  assert.deepStrictEqual(S.schutzInfoLesen('<FeatureInfoResponse xmlns="http://www.esri.com/wms"></FeatureInfoResponse>'),[]);
});
test("Lesen: ArcGIS-XML mit Paaren FieldName/FieldValue",()=>{
  const f=(n,w)=>`<esri_wms:Field><esri_wms:FieldName>${n}</esri_wms:FieldName><esri_wms:FieldValue>${w}</esri_wms:FieldValue></esri_wms:Field>`;
  const x=`<esri_wms:FeatureInfoResponse><esri_wms:FeatureInfoCollection layername="WSG"><esri_wms:FeatureInfo>${f("NAME","Nord")}${f("ZONE","I")}</esri_wms:FeatureInfo>
<esri_wms:FeatureInfo>${f("NAME","Süd")}${f("ZONE","")}</esri_wms:FeatureInfo></esri_wms:FeatureInfoCollection></esri_wms:FeatureInfoResponse>`;
  assert.deepStrictEqual(S.schutzInfoLesen(x),[{NAME:"Nord",ZONE:"I"},{NAME:"Süd"}]);
});
test("BÜK 200: Legendentext als Name, Legende als Kennung, Shape-Felder weg",()=>{
  const f={NRKART:"8","TKLE NR":"552608",BGL:"2.1",LEGENDENTEXT:"Überwiegend Anmoorgleye",LEGENDE:"08 GMn, GGh","Shape Area":"2079","Shape Length":"5105"};
  const n=S.schutzName(f); assert.strictEqual(n.name,"Überwiegend Anmoorgleye"); assert.strictEqual(n.kennung,"08 GMn, GGh");
  assert.ok(!S.schutzFelder(f).some(z=>/shape/i.test(z[0])));
});
test("INSPIRE-GML (SH): je featureMember ein Gebiet, doppelte Felder zusammen, Namen lesbar",()=>{
  const g=(id,t)=>`<gml:featureMember><ps:ProtectedSite><ps:inspireId><base:Identifier><base:localId>${id}</base:localId><base:namespace>DE.SH</base:namespace></base:Identifier></ps:inspireId>
<ps:legalFoundationDate>2014-12-30</ps:legalFoundationDate><gco:CharacterString>DSchG SH</gco:CharacterString><gco:CharacterString>DSchG SH</gco:CharacterString>
<gmd:language>ger</gmd:language><gn:text>${t}</gn:text><ps:siteProtectionClassification>archaeological</ps:siteProtectionClassification></ps:ProtectedSite></gml:featureMember>`;
  const a=S.schutzInfoLesen(`<wfs:FeatureCollection>${g("aKD-1","Burg")}${g("aKD-2","Schanze")}</wfs:FeatureCollection>`);
  assert.strictEqual(a.length,2); assert.strictEqual(a[0].CharacterString,"DSchG SH");
  const n=S.schutzName(a[1]); assert.strictEqual(n.name,"Schanze"); assert.strictEqual(n.kennung,"aKD-2");
  assert.deepStrictEqual(S.schutzFelder(a[0]).map(z=>z[0]+"="+z[1]),["Kennung=aKD-1","Festsetzung=30.12.2014","Rechtsgrundlage=DSchG SH","Bezeichnung=Burg","Schutzart=archäologisches Denkmal"]);
});
