"use strict";
/* Ablauftest Georeferenzierung (geführt): Plan laden, einpassen, Passpunkte, Ampel, GeoTIFF, KMZ, Projektdatei und wieder öffnen */
const test=require("node:test"), assert=require("node:assert");
const {chromium,server,oeffnen,testplan,planPunkt,download}=require("./hilfe.js");

/* GeoTIFF lesen (little endian, ein IFD): Breite, Höhe und EPSG aus den GeoKeys */
function tiffLesen(b){
  assert.strictEqual(b.toString("latin1",0,4),"II*\0","TIFF-Kopf");
  const ifd=b.readUInt32LE(4), n=b.readUInt16LE(ifd), tags={};
  for(let i=0;i<n;i++){ const o=ifd+2+i*12; tags[b.readUInt16LE(o)]={typ:b.readUInt16LE(o+2),anzahl:b.readUInt32LE(o+4),wert:o+8}; }
  const zahl=t=>t.typ===3?b.readUInt16LE(t.wert):b.readUInt32LE(t.wert);
  const geo=tags[34735], keys=[]; const off=geo.anzahl*2>4?b.readUInt32LE(geo.wert):geo.wert;
  for(let i=0;i<geo.anzahl;i++) keys.push(b.readUInt16LE(off+i*2));
  const epsg=keys[keys.findIndex((k,i)=>i%4===0&&k===3072)+3];
  return {breite:zahl(tags[256]),hoehe:zahl(tags[257]),epsg,massstab:!!tags[33550],ankerpunkt:!!tags[33922]};
}

test("Georeferenzierung geführt: vom Plan bis GeoTIFF, KMZ und Projektdatei",async()=>{
  const {s,url}=await server(), browser=await chromium.launch();
  try{
    const {ctx,page,fehler}=await oeffnen(browser,url+"#georef");
    page.on("dialog",d=>d.type()==="prompt"?d.accept("Testprojekt"):d.dismiss());   // Rückfrage bei roter Ampel: abbrechen
    const naechstes=()=>page.textContent("#fuehrungKnopf");
    await page.evaluate(()=>map.setView([52.3,13.25],19,{animate:false}));
    assert.strictEqual(await naechstes(),"Plan laden");
    assert.ok(!await page.isVisible("#gcpVerfahren"),"Verfahren im geführten Ablauf ausgeblendet");

    await page.setInputFiles("#file",await testplan(page));
    await page.click("#cropAll");
    await page.waitForFunction(()=>src&&corners.length===4);
    assert.strictEqual(await naechstes(),"Weiter");
    await page.click("#fuehrungKnopf");
    assert.strictEqual(await naechstes(),"Passpunkte setzen");
    await page.click("#fuehrungKnopf");
    assert.ok(await page.evaluate(()=>gcpMode));
    assert.ok(!await page.isVisible("#fuehrung"),"während des Setzens führt die Statuszeile");

    /* Ziel im Luftbild: Lage vor dem ersten Punkt plus 30/20 Pixel, also eine reine Verschiebung (der Plan rückt nach jedem Punkt nach) */
    const stellen=[[100,100],[700,100],[400,500]], ziele=[];
    for(const [x,y] of stellen){ const p=await planPunkt(page,x,y); ziele.push({x:p.x+30,y:p.y+20}); }
    for(let i=0;i<3;i++){ const p=await planPunkt(page,...stellen[i]);
      await page.mouse.click(p.x,p.y); await page.mouse.click(ziele[i].x,ziele[i].y); }
    assert.strictEqual(await page.evaluate(()=>gcps.length),3);
    await page.click("#gcpBtn");   // Passpunkte setzen beenden
    assert.strictEqual(await naechstes(),"Speichern");
    assert.match(await page.getAttribute("#ampel","class"),/gruen/,await page.textContent("#ampel"));

    await page.click("#fuehrungKnopf");
    assert.ok(await page.isVisible("#exportBtn"),"„Speichern“ öffnet den Schritt Speichern");
    await page.click("#exportBtn");   // ohne Ort: Hinweis und Schritt „Ort finden“ offen
    await page.fill("#ort","Teststadt");
    await page.click(".step .title:has-text(\"Speichern\")");
    const tif=await download(page,()=>page.click("#exportBtn"));
    assert.match(tif.name,/^\d{6}_Teststadt\.tif$/);
    const t=tiffLesen(tif.daten);
    assert.strictEqual(t.epsg,25833,"Brandenburg: UTM 33");
    assert.ok(t.breite>100&&t.hoehe>100&&t.massstab&&t.ankerpunkt);
    const kmz=await download(page,()=>page.click("#kmzBtn"));
    assert.strictEqual(kmz.daten.toString("latin1",0,2),"PK");

    await page.click("#projBtn");
    await page.waitForFunction(()=>document.querySelectorAll("#prjListe .prjZeile").length===1);
    await page.click(".step .title:has-text(\"Plan laden\")");
    const prj=await download(page,()=>page.click("#prjExport"));
    const j=JSON.parse(prj.daten.toString("utf8"));
    assert.strictEqual(j.app,"ubue-projekt");
    assert.strictEqual(j.plaene[0].state.gcps.length,3);

    /* Ein grob falscher 4. Punkt: Ampel rot, Speichern fragt nach (hier abgebrochen) */
    await page.click(".step .title:has-text(\"Feinjustieren\")");
    await page.click("#gcpBtn");
    const p=await planPunkt(page,400,300); await page.mouse.click(p.x,p.y); await page.mouse.click(p.x+60,p.y-50);
    await page.click("#gcpBtn");
    await page.click(".step .title:has-text(\"Speichern\")");
    assert.match(await page.getAttribute("#ampel","class"),/rot/,await page.textContent("#ampel"));
    let geladen=false; page.once("download",()=>{ geladen=true; });
    await page.click("#exportBtn"); await page.waitForTimeout(500);
    assert.ok(!geladen,"bei roter Ampel und Abbruch kein Download");
    assert.deepStrictEqual(fehler,[]);
    await ctx.close();

    /* Projektdatei in einem neuen Browser öffnen */
    const b=await oeffnen(browser,url+"#georef");
    await b.page.setInputFiles("#file",{name:prj.name,mimeType:"application/json",buffer:prj.daten});
    await b.page.waitForFunction(()=>document.querySelectorAll("#prjListe .prjZeile").length===1);
    await b.page.click("#prjListe [data-oeffnen]");
    await b.page.waitForFunction(()=>src&&gcps.length===3);
    assert.deepStrictEqual(b.fehler,[]);
    await b.ctx.close();
  } finally { await browser.close(); s.close(); }
});

test("Georeferenzierung als Experte: ohne Reihenfolge, alle Einstellungen",async()=>{
  const {s,url}=await server(), browser=await chromium.launch();
  try{
    const {ctx,page,fehler}=await oeffnen(browser,url+"#georef");
    await page.click("#menueKnopf");
    await page.click("#menue input[type=checkbox]");
    assert.ok(await page.evaluate(()=>document.body.classList.contains("experte")));
    assert.ok(!await page.isVisible("#fuehrung"));
    assert.ok(!await page.isVisible(".step .num"));
    await page.click(".step .title:has-text(\"Passpunkte\")");   // Passpunkte aufklappen, Ort bleibt offen
    assert.ok(await page.isVisible("#gcpVerfahren")&&await page.isVisible("#q"));
    await page.reload(); await page.waitForFunction(()=>modusAktiv);
    assert.ok(await page.evaluate(()=>experte),"Wahl wird gemerkt");
    assert.deepStrictEqual(fehler,[]);
    await ctx.close();
  } finally { await browser.close(); s.close(); }
});
