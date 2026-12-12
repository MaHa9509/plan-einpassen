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
test("Fläche: im Baufeld, im Puffer mit Abstand, frei; Puffer nach Baufeld geordnet; Hinweis im Kopf",()=>{
  const b=S.steckbriefZeile({...basis,flaeche:true,lage:"baufeld",gebiete:[{name:"Moor"}]});
  assert.strictEqual(b.stufe,"betroffen"); assert.strictEqual(b.ergebnis,"im Baufeld: Moor");
  const p=S.steckbriefZeile({...basis,flaeche:true,lage:"puffer",abstand:"ca. 35 m entfernt",gebiete:[]});
  assert.strictEqual(p.stufe,"puffer"); assert.strictEqual(p.ergebnis,"im Puffer, ca. 35 m entfernt");
  assert.strictEqual(S.steckbriefZeile({...basis,flaeche:true,lage:"",gebiete:[]}).ergebnis,"kein Gebiet in Baufeld und Puffer");
  assert.deepStrictEqual(S.steckbriefOrdnen([{kategorie:"o",stufe:"offen"},p,b]).map(z=>z.stufe),["betroffen","puffer","offen"]);
  assert.match(S.steckbriefText({stelle:"s",datum:"d",hinweis:"Prüfraster ca. 4 m"},[b],[]),/Abfrage: d\nPrüfraster ca\. 4 m\n/);
});
test("Bauzeiten im Kopf: eigener Abschnitt in Text und HTML",()=>{
  const kopf={stelle:"S",land:"Brandenburg",datum:"D",bauzeiten:["Gehölze: 01.03.–30.09., Verbot (§ 39 BNatSchG)"]};
  assert.match(S.steckbriefText(kopf,[],[]),/\nBauzeiten \(Sperrfristen\):\n- Gehölze: 01\.03\.–30\.09\., Verbot/);
  assert.match(S.steckbriefHtml(kopf,[],[]),/<b>Bauzeiten \(Sperrfristen\):<\/b><\/p><ul><li>Gehölze/);
});
