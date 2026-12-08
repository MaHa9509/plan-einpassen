"use strict";
const test=require("node:test"), assert=require("node:assert");
const L=require("../lib/laerm.js");
const nah=(a,b,eps=1e-9)=>assert.ok(Math.abs(a-b)<eps,`${a} ≠ ${b}`);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);   // Testpunkte in Metern

test("Korrektur: Abstandsverdopplung −6 dB (Punktquelle) bzw. −3 dB (Linienquelle)",()=>{
  nah(L.laermKorrektur(20,20,10),20*Math.log10(2)); nah(L.laermKorrektur(10,20,10),10*Math.log10(2));
  nah(L.laermKorrektur(20,10,10),0);
  assert.strictEqual(L.laermKorrektur(20,10,0),null); assert.strictEqual(L.laermKorrektur(20,0,10),null);
});
test("Energetische Summe: zwei gleiche Pegel +3 dB, leere Liste null",()=>{
  nah(L.laermSumme([60,60]),60+10*Math.log10(2)); nah(L.laermSumme([70]),70);
  nah(L.laermSumme([70,null,NaN]),70); assert.strictEqual(L.laermSumme([]),null);
});
test("Zahl aus Eingabe mit Komma oder Punkt",()=>{
  assert.strictEqual(L.laermZahl("72,4"),72.4); assert.strictEqual(L.laermZahl("72.4"),72.4);
  assert.strictEqual(L.laermZahl(""),null); assert.strictEqual(L.laermZahl(undefined),null);
});
test("Richtwerte AVV Baulärm Nr. 3.1.1",()=>{
  assert.strictEqual(L.laermRichtwert(4,"tag"),55); assert.strictEqual(L.laermRichtwert(4,"nacht"),40);
  assert.strictEqual(L.laermRichtwert(0,"tag"),null); assert.strictEqual(L.laermRichtwert(undefined,"tag"),null);
});
test("Ergebnisse: zwei Maschinen, ein Immissionsort, Summe und Überschreitung",()=>{
  const S={k:20,pts:[
    {id:1,type:"A",x:0,y:0,mp:3,lm:"80"}, {id:2,type:"A",x:100,y:0,mp:4,lm:"80"},
    {id:3,type:"M",x:10,y:0}, {id:4,type:"M",x:110,y:0},
    {id:5,type:"I",x:50,y:0,gebiet:4,zeit:"tag"}]};
  const [r]=L.laermErgebnisse(S,dist);
  nah(r.parts[0].li,80-20*Math.log10(50/10)); nah(r.parts[1].li,r.parts[0].li);
  nah(r.sum,r.parts[0].li+10*Math.log10(2)); assert.strictEqual(r.irw,55); nah(r.ue,r.sum-55);
  assert.strictEqual(r.incomplete,false);
});
test("Ergebnisse: Maschine ohne Messwert macht das Ergebnis unvollständig",()=>{
  const S={k:20,pts:[{id:1,type:"A",x:0,y:0,mp:2,lm:""},{id:2,type:"M",x:10,y:0},{id:3,type:"I",x:40,y:0}]};
  const [r]=L.laermErgebnisse(S,dist);
  assert.strictEqual(r.sum,null); assert.strictEqual(r.incomplete,true); assert.strictEqual(r.ue,null);
});
test("Migration v1 → v2: Messort mit Quelle und nächster Messort",()=>{
  const S={pts:[{id:1,type:"A",x:0,y:0},{id:2,type:"M",x:5,y:0,src:1,lm:"71"},{id:3,type:"A",x:100,y:0},{id:4,type:"M",x:90,y:0,lm:"66"}]};
  L.laermMigrieren(S,dist);
  assert.strictEqual(S.v,2); assert.strictEqual(S.pts[0].mp,2); assert.strictEqual(S.pts[0].lm,"71");
  assert.strictEqual(S.pts[2].mp,4); assert.strictEqual(S.pts[2].lm,"66");
});
