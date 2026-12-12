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
      await page.waitForFunction(()=>modusAktiv==="karten"&&MODI.karten.geladen&&document.querySelector("#schutzAbschnitt .schutzTab"));
      assert.ok(await page.evaluate(()=>SD.gruppen.length>3&&document.querySelectorAll("#schutzAbschnitt .schutzTab").length===SD.gruppen.length&&document.querySelectorAll("#schutzAbschnitt input[data-schutz]").length>3));
      assert.strictEqual(await page.evaluate(()=>document.querySelectorAll(".gewRow input").length),2);   // Gewässer und Gewässerkilometer
      /* Kästchen „Alle“ schaltet das ganze Schutzgut ein und wieder aus */
      assert.ok(await page.evaluate(()=>{ const a=document.querySelector("[data-schutz-gruppe]"); a.click();
        const an=document.querySelectorAll("#schutzAbschnitt input[data-schutz]:checked").length===document.querySelectorAll("#schutzAbschnitt input[data-schutz]:not(:disabled)").length;
        document.querySelector("[data-schutz-gruppe]").click(); return an&&schutzAn.length===0; }));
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

test("Steckbrief: alle Kategorien an einer Stelle, betroffen zuerst, kopierbar",async()=>{
  const {s,url}=await server(), browser=await chromium.launch();
  try{
    const {ctx,page,fehler}=await oeffnen(browser,url+"#karten");
    await ctx.grantPermissions(["clipboard-read","clipboard-write"],{origin:new URL(url).origin});
    /* Nachgestellter BfN-Dienst: an der Stelle liegt ein Naturschutzgebiet, sonst nichts; andere Dienste antworten nicht */
    await page.route(/GetFeatureInfo/,r=>{ const q=new URL(r.request().url()).searchParams.get("QUERY_LAYERS")||"";
      if(!r.request().url().includes("geodienste.bfn.de")) return r.abort();
      r.fulfill({contentType:"application/vnd.ogc.gml",body:q==="Naturschutzgebiete"
        ?'<wfs:FeatureCollection><gml:featureMember><NSG><NAME>Testmoor</NAME><CDDA_ID>12345</CDDA_ID></NSG></gml:featureMember></wfs:FeatureCollection>'
        :'<wfs:FeatureCollection></wfs:FeatureCollection>'}); });
    await page.waitForFunction(()=>MODI.karten.geladen&&typeof steckbriefErstellen==="function");
    await page.evaluate(()=>map.setView([52.3,13.25],15,{animate:false}));
    await page.click("#pfStelle");
    const r=await page.locator("#map").boundingBox();
    await page.mouse.click(r.x+r.width/2,r.y+r.height/2);
    await page.waitForSelector("#sbFenster.open");
    const zeilen=await page.$$eval("#sbInhalt tbody tr",tr=>tr.map(x=>[x.className,x.cells[0].textContent,x.cells[1].textContent]));
    assert.deepStrictEqual(zeilen[0],["sb-betroffen","Naturschutzgebiete","Testmoor, 12345"]);
    assert.ok(zeilen.some(z=>z[0]==="sb-frei"&&z[1]==="FFH-Gebiete"||z[0]==="sb-frei"),"freie Kategorien");
    assert.ok(zeilen.some(z=>z[0]==="sb-offen"),"nicht erreichbare Dienste als nicht geprüft");
    assert.match(await page.textContent("#sbInhalt"),/Brandenburg/);
    assert.match(await page.textContent("#sbInhalt"),/Bauzeiten \(Sperrfristen\):.*§ 17 BbgNatSchAG/s);   // Sperrfristen des Landes
    await page.click("#sbKopie");
    await page.waitForFunction(()=>/kopiert|nicht möglich/.test($("status").textContent));
    assert.match(await page.textContent("#status"),/kopiert/);
    assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/^Steckbrief Schutzgebiete und Restriktionen\n/);
    assert.deepStrictEqual(fehler,[]);
    await ctx.close();
  } finally { await browser.close(); s.close(); }
});
