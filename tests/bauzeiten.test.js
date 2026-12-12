"use strict";
const test=require("node:test"), assert=require("node:assert");
const B=require("../lib/bauzeiten.js");

test("Gehölze: Überschneidung mit 01.03.–30.09., auch über mehrere Jahre",()=>{
  const t=B.bauzeitPruefen("gehoelz","2027-02-15","2027-03-15","NI");
  assert.strictEqual(t.length,1); assert.strictEqual(t[0].stufe,"rot");
  assert.deepStrictEqual(t[0].tage,[{von:"2027-03-01",bis:"2027-03-15"}]);
  assert.deepStrictEqual(B.bauzeitPruefen("gehoelz","2027-10-01","2028-02-29","NI"),[]);
  assert.strictEqual(B.bauzeitPruefen("gehoelz","2027-09-30","2028-03-01","NI")[0].tage.length,2);
});
test("Sperrzeit über den Jahreswechsel (Fledermaus-Winterquartier 01.10.–31.03.)",()=>{
  assert.deepStrictEqual(B.bauzeitPruefen("quartier","2028-03-20","2028-04-10","HE")[0].tage,[{von:"2028-03-20",bis:"2028-03-31"}]);
  assert.deepStrictEqual(B.bauzeitPruefen("quartier","2027-12-24","2027-12-24","HE")[0].tage,[{von:"2027-12-24",bis:"2027-12-24"}]);
  assert.deepStrictEqual(B.bauzeitPruefen("quartier","2027-04-01","2027-09-30","HE"),[]);
});
test("Landesregeln nur im Land, rote Regeln zuerst; ganzjährige immer",()=>{
  assert.deepStrictEqual(B.bauzeitPruefen("gehoelz","2027-11-01","2027-11-30","BY").map(t=>t.norm),["Art. 16 Abs. 1 S. 1 Nr. 1 BayNatSchG"]);
  assert.deepStrictEqual(B.bauzeitPruefen("gehoelz","2027-11-01","2027-11-30","SH").map(t=>t.tage[0].bis),["2027-11-14"]);
  assert.deepStrictEqual(B.bauzeitPruefen("gehoelz","2027-05-01","2027-05-02","MV").map(t=>t.stufe),["rot","gelb"]);
  assert.deepStrictEqual(B.bauzeitPruefen("gehoelz","2027-05-02","2027-05-01","MV"),[]);   // bis vor von
});
test("Zeile fürs Protokoll",()=>{
  const t=B.bauzeitPruefen("gehoelz","2027-02-15","2027-03-15","NI");
  assert.strictEqual(B.bauzeitText("Gehölze fällen","2027-02-15","2027-03-15",t),"Gehölze fällen, 15.02.2027–15.03.2027: Verbot 01.03.2027–15.03.2027 (§ 39 Abs. 5 S. 1 Nr. 2 BNatSchG).");
  assert.strictEqual(B.bauzeitText("Gehölze fällen","2027-10-01","2027-10-02",[]),"Gehölze fällen, 01.10.2027–02.10.2027: keine Sperrfrist.");
});
test("Sperrfristen für den Steckbrief: Bund und nur das eigene Land, Verbote zuerst",()=>{
  const z=B.bauzeitSperrfristen("BB");
  assert.strictEqual(z[0],"Gehölze fällen, roden, auf den Stock setzen: 01.03.–30.09., Verbot (§ 39 Abs. 5 S. 1 Nr. 2 BNatSchG)");
  assert.ok(z.some(t=>t.includes("§ 17 BbgNatSchAG")&&t.includes("ganzjährig, falls zutreffend")));
  assert.ok(!z.some(t=>t.includes("BayNatSchG")));
  assert.ok(B.bauzeitSperrfristen("").length<z.length);
});
