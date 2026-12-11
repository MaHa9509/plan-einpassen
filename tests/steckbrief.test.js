"use strict";
const test=require("node:test"), assert=require("node:assert");
const S=require("../lib/steckbrief.js");
const basis={gruppe:"Natur",kategorie:"Naturschutzgebiete",recht:"§ 23 BNatSchG",quelle:"BfN"};

test("Zeile: betroffen mit Name, Zone und Kennung, doppelte Gebiete einmal",()=>{
  const z=S.steckbriefZeile({...basis,gebiete:[{name:"Moor",kennung:"NSG 12"},{name:"Moor",kennung:"NSG 12"},{name:"",zone:"Zone II"}]});
  assert.strictEqual(z.stufe,"betroffen");
  assert.strictEqual(z.ergebnis,"Moor, NSG 12; Naturschutzgebiete, Zone II");
});
test("Zeile: frei und die drei Fälle „nicht geprüft“",()=>{
  assert.strictEqual(S.steckbriefZeile({...basis,gebiete:[]}).stufe,"frei");
  for(const f of [{gestoert:true},{ohneDienst:true},{fehler:true}]){
    const z=S.steckbriefZeile({...basis,...f,gebiete:[]}); assert.strictEqual(z.stufe,"offen"); assert.match(z.ergebnis,/nicht geprüft/); }
});
test("Ordnen: betroffen, nicht geprüft, frei; sonst Reihenfolge behalten",()=>{
  const z=[{kategorie:"a",stufe:"frei"},{kategorie:"b",stufe:"offen"},{kategorie:"c",stufe:"betroffen"},{kategorie:"d",stufe:"frei"},{kategorie:"e",stufe:"betroffen"}];
  assert.deepStrictEqual(S.steckbriefOrdnen(z).map(x=>x.kategorie),["c","e","b","a","d"]);
});
test("Text: Kopf, Tabelle mit Tabulatoren, Hinweise, Fuß",()=>{
  const z=[S.steckbriefZeile({...basis,gebiete:[{name:"Moor"}]})];
  const t=S.steckbriefText({stelle:"52,30000° N, 13,25000° O",land:"Brandenburg",datum:"11.12.2026"},z,["Altlasten: untere Bodenschutzbehörde"]);
  assert.match(t,/^Steckbrief Schutzgebiete und Restriktionen\nStelle: 52,30000° N, 13,25000° O \(Brandenburg\)\nAbfrage: 11\.12\.2026/);
  assert.match(t,/\nNaturschutzgebiete\tMoor\t§ 23 BNatSchG\tBfN\n/);
  assert.match(t,/- Altlasten: untere Bodenschutzbehörde/);
  assert.match(t,/Maßgeblich sind die Verordnungen/);
});
test("HTML: Werte maskiert, Stufe als Klasse",()=>{
  const z=[S.steckbriefZeile({...basis,gebiete:[{name:"<b>X</b> & Y"}]})];
  const h=S.steckbriefHtml({stelle:"s",datum:"d"},z,[]);
  assert.match(h,/<tr class="sb-betroffen"><td>Naturschutzgebiete<\/td><td>&lt;b&gt;X&lt;\/b&gt; &amp; Y<\/td>/);
  assert.doesNotMatch(h,/Nicht als Karte/);
});
