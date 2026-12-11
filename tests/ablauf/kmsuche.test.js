"use strict";
/* Ablauftest Bahn-km-Suche: „6135 km 30,5“ in der Ortssuche (Gleise und Kilometersteine aus dem Repo, Streckenverzeichnis hier vorgegeben) */
const test=require("node:test"), assert=require("node:assert");
const {chromium,server,oeffnen}=require("./hilfe.js");

test("Bahn-km-Suche: Strecke und km, Fenster mit UTM des Landes",async()=>{
  const {s,url}=await server(), browser=await chromium.launch();
  try{
    const {ctx,page,fehler}=await oeffnen(browser,url+"#karten");
    await page.route(/bahngleise\/strecken\.json/,r=>r.fulfill({status:200,contentType:"application/json",
      body:JSON.stringify({stand:"test",s:{"6135":["257_67","258_67","258_68","259_67","259_68","260_67","261_66","261_67","262_66"]}})}));
    await page.waitForFunction(()=>modusAktiv==="karten"&&MODI.karten.geladen);
    await page.fill("#q","6135 km 30,5"); await page.press("#q","Enter");
    await page.waitForSelector(".gipop:has-text('Strecke 6135')",{timeout:20000});
    const t=await page.innerText(".gipop");
    assert.match(t,/km 30,500/); assert.match(t,/EPSG:25833/);
    assert.deepStrictEqual(fehler,[]);
    await ctx.close();
  } finally { await browser.close(); s.close(); }
});
