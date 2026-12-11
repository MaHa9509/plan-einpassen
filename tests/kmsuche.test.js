"use strict";
const test=require("node:test"), assert=require("node:assert");
const K=require("../lib/kmsuche.js");

test("Eingabe: Strecke und km in mehreren Schreibweisen, km allein, sonst null",()=>{
  for(const t of ["6107 km 23,4","Strecke 6107 km 23.4","6107/23,4","6107 23,4","strecke 6107 km23,4"])
    assert.deepStrictEqual(K.kmEingabe(t),{strecke:"6107",km:23.4},t);
  assert.deepStrictEqual(K.kmEingabe("km 5"),{strecke:"",km:5});
  for(const t of ["Berlin","10115 Berlin","52.5 13.4","km","610 km 3"]) assert.strictEqual(K.kmEingabe(t),null,t);
});
test("Abstand zur Linie",()=>{
  const linie=[{lat:52,lng:13},{lat:52,lng:13.01}];
  assert.ok(Math.abs(K.kmAbstandLinie({lat:52.0001,lng:13.005},linie)-11.05)<0.2);
  assert.ok(Math.abs(K.kmAbstandLinie({lat:52,lng:12.999},linie)-68.5)<1);
});
test("Orte: interpoliert zwischen zwei Steinen, Steine beidseits eine Stelle",()=>{
  const s=[{lat:52,lng:13,v:23.2},{lat:52.00004,lng:13,v:23.2},{lat:52,lng:13.00586,v:23.6},{lat:52,lng:13.00293,v:23.4}];
  const o=K.kmOrte(s,23.3);
  assert.strictEqual(o.length,1); assert.strictEqual(o[0].a,23.2); assert.strictEqual(o[0].b,23.4);
  assert.ok(Math.abs(o[0].lng-13.001465)<2e-5);
  assert.strictEqual(K.kmOrte(s,23.4)[0].a,23.4);   // genau auf einem Stein
});
test("Orte: Steine, die nicht zusammenpassen, und zwei getrennte Stellen (Kilometersprung)",()=>{
  assert.deepStrictEqual(K.kmOrte([{lat:52,lng:13,v:10},{lat:52.1,lng:13,v:10.2}],10.1),[]);
  const s=[{lat:52,lng:13,v:10},{lat:52,lng:13.00293,v:10.2},{lat:53,lng:13,v:10},{lat:53,lng:13.003,v:10.2}];
  assert.strictEqual(K.kmOrte(s,10.1).length,2);
});
