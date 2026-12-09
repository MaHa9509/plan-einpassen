"use strict";
const test=require("node:test"), assert=require("node:assert");
const P=require("../lib/projekte.js");

const ecken=[[48,11],[48,11.01],[47.99,11.01],[47.99,11]];
const plan=(name,zeit)=>({name,gespeichert:zeit,state:{app:"plan-einpassen",corners:ecken},bild:"data:image/png;base64,AA",
  karte:{bild:"data:image/png;base64,BB",grenze:[[47.99,11],[48,11.01]]}});

test("Name: frei bleibt, belegt bekommt eine Nummer (ohne Groß/klein)",()=>{
  assert.strictEqual(P.projektName("Lageplan",[]),"Lageplan");
  assert.strictEqual(P.projektName("Lageplan",["lageplan"]),"Lageplan (2)");
  assert.strictEqual(P.projektName("Lageplan",["Lageplan","Lageplan (2)"]),"Lageplan (3)");
  assert.strictEqual(P.projektName("  ",[]),"Plan");
});
test("Liste: zuletzt gespeicherte zuerst",()=>{
  assert.deepStrictEqual(P.planeSortiert([plan("a","2026-12-01T10:00"),plan("b","2026-12-09T08:00"),plan("c","")]).map(p=>p.name),["b","a","c"]);
});
test("Projektdatei: bauen und wieder lesen",()=>{
  const d=P.projektDatei({name:"B 27 Ausbau",erstellt:"2026-12-09"},[plan("Lageplan","2026-12-09T09:00")]);
  assert.strictEqual(d.app,"ubue-projekt");
  const l=P.projektDateiLesen(JSON.parse(JSON.stringify(d)));
  assert.strictEqual(l.name,"B 27 Ausbau");
  assert.deepStrictEqual(l.plaene[0].karte.grenze,[[47.99,11],[48,11.01]]);
});
test("Projektdatei: Fremdes und Kaputtes wird abgewiesen oder übergangen",()=>{
  assert.throws(()=>P.projektDateiLesen({app:"plan-einpassen"}),/keine Projektdatei/);
  assert.throws(()=>P.projektDateiLesen({app:"ubue-projekt",plaene:[{name:"x"}]}),/ohne lesbare Pläne/);
  const l=P.projektDateiLesen({app:"ubue-projekt",plaene:[plan("gut",""),{...plan("kein Bild",""),bild:"http://x"},{...plan("Karte kaputt",""),karte:{bild:"x",grenze:1}}]});
  assert.deepStrictEqual(l.plaene.map(p=>[p.name,!!p.karte]),[["gut",true],["Karte kaputt",false]]);
});
test("Sicherung: nie, aktuell, seitdem geändert; ohne Pläne kein Hinweis",()=>{
  assert.deepStrictEqual(P.sicherungsStand({name:"x"},[]),{text:"",warnen:false});
  assert.deepStrictEqual(P.sicherungsStand({name:"x"},[plan("a","2026-12-09T10:00")]),{text:"Noch nicht als Datei gesichert.",warnen:true});
  assert.deepStrictEqual(P.sicherungsStand({gesichert:"2026-12-09T11:00"},[plan("a","2026-12-09T10:00")]),{text:"Zuletzt am 09.12.26 als Datei gesichert.",warnen:false});
  assert.deepStrictEqual(P.sicherungsStand({gesichert:"2026-12-09T11:00"},[plan("a","2026-12-09T11:05")]),{text:"Zuletzt am 09.12.26 als Datei gesichert, seitdem geändert.",warnen:true});
});
