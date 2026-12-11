"use strict";
const test=require("node:test"), assert=require("node:assert");
const F=require("../lib/fuehrung.js");

test("Ampel: unter 3 Passpunkten gelb und nicht prüfbar",()=>{
  for(const a of [[],[0.2],[0,0]]){ const r=F.ampel(a,"auto"); assert.strictEqual(r.stufe,"gelb"); assert.strictEqual(r.rms,undefined); }
});
test("Ampel: Grenzen 1 m und 3 m",()=>{
  assert.strictEqual(F.ampel([0.5,0.5,0.5],"auto").stufe,"gruen");
  assert.strictEqual(F.ampel([0.99,0.99,0.99],"auto").stufe,"gruen");
  assert.strictEqual(F.ampel([1,1,1],"auto").stufe,"gelb");
  assert.strictEqual(F.ampel([2.9,2.9,2.9],"helmert").stufe,"gelb");
  assert.strictEqual(F.ampel([3,3,3],"auto").stufe,"rot");
});
test("Ampel: mittlere Abweichung und schlechtester Punkt",()=>{
  const r=F.ampel([3,4,0],"auto");
  assert.ok(Math.abs(r.rms-Math.sqrt(25/3))<1e-9);
  assert.strictEqual(r.schlechtester,1);
  assert.match(r.text,/Punkt 2 weicht am stärksten ab \(4,0 m\)/);
  assert.match(r.text,/2,9 m/);
});
test("Ampel: TPS und Dreiecksnetz sind nicht prüfbar",()=>{
  for(const v of ["tps","mesh"]){ const r=F.ampel([0,0,0,0],v); assert.strictEqual(r.stufe,"gelb"); assert.match(r.text,/Kontrollpunkt/); }
});
test("Passpunkt nah: unter 15 % der Diagonale, der nächste zählt",()=>{
  const w=300,h=400;   // Diagonale 500, Grenze 75
  assert.strictEqual(F.passpunktNah([],[10,10],w,h),0);
  assert.strictEqual(F.passpunktNah([[0,0],[300,400]],[150,200],w,h),0);
  assert.strictEqual(F.passpunktNah([[0,0],[60,0]],[50,0],w,h),2);
  assert.strictEqual(F.passpunktNah([[0,0]],[74,0],w,h),1);
  assert.strictEqual(F.passpunktNah([[0,0]],[76,0],w,h),0);
});
test("Anleitung: zählt bis 3, danach keine",()=>{
  assert.match(F.passpunktAnleitung(0,false),/^Punkt 1 von mindestens 3/);
  assert.match(F.passpunktAnleitung(2,false),/^Punkt 3/);
  assert.match(F.passpunktAnleitung(4,true),/^Punkt 5: dieselbe Stelle im Luftbild/);
  assert.strictEqual(F.passpunktAnleitung(3,false),"");
});
test("Nächster Schritt: Plan, Einpassen, Passpunkte, Speichern",()=>{
  assert.strictEqual(F.naechsterSchritt({plan:false}).aktion,"plan");
  assert.strictEqual(F.naechsterSchritt({plan:true,eingepasst:false}).aktion,"eingepasst");
  assert.strictEqual(F.naechsterSchritt({plan:true,eingepasst:true,punkte:2}).aktion,"punkte");
  assert.strictEqual(F.naechsterSchritt({plan:true,eingepasst:true,punkte:1,setzen:true}),null);
  assert.strictEqual(F.naechsterSchritt({plan:true,eingepasst:true,punkte:3}).aktion,"speichern");
});
