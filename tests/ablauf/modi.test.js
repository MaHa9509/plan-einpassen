"use strict";
/* Ablauftests Lärmmessung und Karten: Modus öffnen, Grundfunktion, keine Skriptfehler, PC und Handy */
const test=require("node:test"), assert=require("node:assert");
const {chromium,server,oeffnen,download}=require("./hilfe.js");

test("Lärmmessung: Messpunkt setzen und Projekt speichern",async()=>{
  const {s,url}=await server(), browser=await chromium.launch();
  try{
    const {ctx,page,fehler}=await oeffnen(browser,url+"#laerm");
    await page.waitForFunction(()=>modusAktiv==="laerm"&&MODI.laerm.geladen);
    await page.evaluate(()=>lmSetzenUm("M"));
    const r=await page.locator("#map").boundingBox();
    await page.mouse.click(r.x+r.width/2,r.y+r.height/2);
    assert.strictEqual(await page.evaluate(()=>LS.pts.length),1);
    assert.ok(await page.isVisible("#lmBlatt"),"A4-Blatt sichtbar");
    const d=await download(page,()=>page.click("#lmSpeichern"));
    assert.strictEqual(JSON.parse(d.daten.toString("utf8")).pts.length,1);
    assert.deepStrictEqual(fehler,[]);
    await ctx.close();
  } finally { await browser.close(); s.close(); }
});

test("Karten: Schutzgebiete laden, am PC und am Handy",async()=>{
  const {s,url}=await server(), browser=await chromium.launch();
  try{
    for(const opt of [{},{viewport:{width:390,height:800},hasTouch:true,isMobile:true}]){
      const {ctx,page,fehler}=await oeffnen(browser,url+"#karten",opt);
      await page.waitForFunction(()=>modusAktiv==="karten"&&MODI.karten.geladen&&document.querySelector("#schutzAbschnitt details"));
      assert.ok(await page.evaluate(()=>document.querySelectorAll("#schutzAbschnitt input[data-schutz]").length>10));
      assert.deepStrictEqual(fehler,[]);
      await ctx.close();
    }
  } finally { await browser.close(); s.close(); }
});

test("Startseite: Aufgabe wählen, abwählbar und über das Menü wieder erreichbar",async()=>{
  const {s,url}=await server(), browser=await chromium.launch();
  try{
    for(const opt of [{},{viewport:{width:390,height:800},hasTouch:true,isMobile:true}]){
      const {ctx,page,fehler}=await oeffnen(browser,url,opt);
      assert.ok(await page.isVisible("#startseite"),"ohne Adresse erscheint die Startseite");
      assert.strictEqual(await page.locator("#startseite .kachel").count(),3);
      await page.check("#startAus");
      await page.click('#startseite .kachel[data-modus="karten"]');
      await page.waitForFunction(()=>modusAktiv==="karten");
      assert.ok(!await page.isVisible("#startseite"));
      await page.goto(url); await page.waitForFunction(()=>modusAktiv);   // ohne #karten
      assert.ok(!await page.isVisible("#startseite"),"angekreuzt: beim nächsten Öffnen nicht mehr");
      if(opt.isMobile) await page.click("#modusKnopf .zu"); else await page.click("#menueKnopf");
      await page.click('.menueZeile:has-text("Startseite"):visible');
      assert.ok(await page.isVisible("#startseite")&&await page.isChecked("#startAus"));
      assert.ok(await page.isVisible("#startWeiter"),"Weiterarbeiten mit dem zuletzt genutzten Modus");
      await page.uncheck("#startAus"); await page.click("#startWeiter");
      await page.goto(url); await page.waitForFunction(()=>modusAktiv);
      assert.ok(await page.isVisible("#startseite"));
      assert.deepStrictEqual(fehler,[]);
      await ctx.close();
    }
  } finally { await browser.close(); s.close(); }
});
