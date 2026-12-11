"use strict";
const test=require("node:test"), assert=require("node:assert");
const B=require("../lib/betroffen.js");
const quadrat=[[20,20],[60,20],[60,60],[20,60]];
/* Bild 100 × 100 mit einem farbigen Rechteck x0..x1, y0..y1 */
const bild=(x0,y0,x1,y1)=>i=>{ const x=i%100, y=Math.floor(i/100); return x>=x0&&x<x1&&y>=y0&&y<y1?200:0; };

test("Innen und Randabstand",()=>{
  assert.ok(B.btInnen(30,30,quadrat)); assert.ok(!B.btInnen(70,30,quadrat));
  assert.strictEqual(B.btRand(70,30,quadrat),10); assert.strictEqual(B.btRand(30,30,quadrat),10);
});
test("Gebiet im Baufeld",()=>{
  const r=B.btBild(bild(30,30,40,40),100,100,quadrat,10);
  assert.ok(r.drin.length>=1); assert.ok(r.drin.every(([x,y])=>B.btInnen(x,y,quadrat)));
});
test("Gebiet im Puffer mit kürzestem Abstand, außerhalb des Puffers nichts",()=>{
  const r=B.btBild(bild(68,30,80,40),100,100,quadrat,10);
  assert.strictEqual(r.drin.length,0); assert.ok(Math.abs(r.naechst.d-8.5)<1e-9);
  assert.strictEqual(B.btBild(bild(75,30,80,40),100,100,quadrat,10).naechst,null);
});
test("Randlinie des Nachbargebiets zählt nicht als im Baufeld",()=>{
  const r=B.btBild(bild(59,20,62,60),100,100,quadrat,10);
  assert.strictEqual(r.drin.length,0); assert.strictEqual(r.naechst.d,0);
});
test("Undurchsichtiges Bild erkannt; Abstandstext",()=>{
  assert.ok(B.btBild(()=>255,100,100,quadrat,10).undurchsichtig);
  assert.strictEqual(B.btAbstandText(3),"angrenzend"); assert.strictEqual(B.btAbstandText(31),"ca. 35 m entfernt");
});
