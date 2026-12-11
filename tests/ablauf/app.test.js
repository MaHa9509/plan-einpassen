"use strict";
/* Ablauftests App: Start ohne Netz (Service Worker), Dienst-Ampel bei gestörtem Landesdienst */
const test=require("node:test"), assert=require("node:assert");
const {chromium,server,oeffnen}=require("./hilfe.js");

test("App: Manifest da, startet nach dem ersten Besuch auch ohne Netz",async()=>{
  const {s,url}=await server(), browser=await chromium.launch();
  try{
    const {ctx,page,fehler}=await oeffnen(browser,url+"#georef",{serviceWorkers:"allow"});
    const m=await (await page.request.get(url+"manifest.webmanifest")).json();
    assert.strictEqual(m.name,"UBÜ Maps"); assert.ok(m.icons.length>=2);
    await page.evaluate(()=>navigator.serviceWorker.ready);
    await page.reload(); await page.waitForFunction(()=>modusAktiv&&navigator.serviceWorker.controller);   // jetzt über den Service Worker geladen
    await ctx.setOffline(true);
    await page.reload(); await page.waitForFunction(()=>modusAktiv==="georef");
    assert.ok(await page.isVisible("#fuehrung"),"ohne Netz bedienbar");
    assert.deepStrictEqual(fehler,[]);
    await ctx.close();
  } finally { await browser.close(); s.close(); }
});

test("Dienst-Ampel: gestörtes Luftbild des Landes wird gemeldet",async()=>{
  const {s,url}=await server(), browser=await chromium.launch();
  try{
    const ctx=await browser.newContext({serviceWorkers:"block"}), page=await ctx.newPage(), fehler=[];
    page.on("pageerror",e=>fehler.push(e.message));
    const eigen=new URL(url).origin;
    await page.route(u=>u.origin!==eigen,r=>r.abort());
    await page.route(/dienste\/status\.json/,r=>r.fulfill({contentType:"application/json",
      body:JSON.stringify({geprueft:"2026-12-09T12:23Z",laender:{BB:{dop:{ok:false,meldung:"keine Antwort"}}}})}));
    await page.goto(url+"#georef"); await page.waitForFunction(()=>modusAktiv&&DIENSTSTATUS);
    await page.evaluate(()=>map.setView([52.3,13.25],15,{animate:false}));
    await page.waitForFunction(()=>/Luftbild Brandenburg laut Prüfung vom 9\.12\.2026 gestört/.test($("status").textContent));
    assert.deepStrictEqual(fehler,[]);
    await ctx.close();
  } finally { await browser.close(); s.close(); }
});
