"use strict";
/* Ablauftest Bauzeiten-Check: über das ⋯-Menü öffnen, Gehölzrodung im März ergibt ein Verbot, am PC und am Handy */
const test=require("node:test"), assert=require("node:assert");
const {chromium,server,oeffnen}=require("./hilfe.js");

test("Bauzeiten-Check: Verbot für Gehölze im März, Zeile kopieren",async()=>{
  const {s,url}=await server(), browser=await chromium.launch();
  try{
    for(const opt of [{},{viewport:{width:390,height:800},hasTouch:true,isMobile:true}]){
      const {ctx,page,fehler}=await oeffnen(browser,url+"#karten",opt);
      await ctx.grantPermissions(["clipboard-read","clipboard-write"]);
      await page.waitForFunction(()=>modusAktiv==="karten"&&MODI.karten.geladen);
      if(opt.isMobile){ await page.click("#modusKnopf"); await page.click("#modusKnopf .menueZeile:has-text('Bauzeiten-Check')"); }
      else { await page.click("#menueKnopf"); await page.click("#menue .menueZeile:has-text('Bauzeiten-Check')"); }
      await page.waitForSelector("#bzFenster.open");
      await page.selectOption("#bzLand","NI");
      await page.fill("#bzVon","2027-02-15"); await page.fill("#bzBis","2027-03-15");
      assert.match(await page.innerText("#bzErg"),/Verbot 01\.03\.2027–15\.03\.2027/);
      await page.click("#bzKopie"); await page.waitForFunction(()=>/kopiert/.test(document.getElementById("status").textContent));
      assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/§ 39 Abs\. 5 S\. 1 Nr\. 2 BNatSchG/);
      if(process.env.BILDER) await page.screenshot({path:process.env.BILDER+(opt.isMobile?"bz_handy.png":"bz_pc.png")});
      assert.deepStrictEqual(fehler,[]);
      await ctx.close();
    }
  } finally { await browser.close(); s.close(); }
});
