"use strict";
/* Ablauftest Betroffenheit: „Baufeld prüfen“, Puffer 300 m, Fläche zeichnen, „Fertig“. Der BfN-Dienst ist nachgestellt:
   Naturschutzgebiete mitten in der Fläche, Landschaftsschutzgebiete knapp rechts daneben, alles andere leer */
const test=require("node:test"), assert=require("node:assert");
const {chromium,server,oeffnen}=require("./hilfe.js");

test("Betroffenheit: im Baufeld mit Name, im Puffer mit Abstand, Rest frei oder nicht geprüft",async()=>{
  const {s,url}=await server(), browser=await chromium.launch();
  try{
    const {ctx,page,fehler}=await oeffnen(browser,url+"#karten");
    await page.waitForFunction(()=>modusAktiv==="karten"&&MODI.karten.geladen);
    const png=await page.evaluate(()=>{ const bild=(x0,x1,y0,y1)=>{ const c=document.createElement("canvas"); c.width=c.height=512;
      const g=c.getContext("2d"); g.fillStyle="#cc0000"; g.fillRect(x0*512,y0*512,(x1-x0)*512,(y1-y0)*512); return c.toDataURL("image/png").split(",")[1]; };
      return {mitte:bild(.45,.55,.45,.55),rechts:bild(.62,.66,.4,.6),leer:bild(0,0,0,0)}; });
    const cors={"Access-Control-Allow-Origin":"*"};
    await page.route(/geodienste\.bfn\.de/,r=>{ const q=new URL(r.request().url()).searchParams;
      if(q.get("REQUEST")==="GetFeatureInfo") return r.fulfill({status:200,headers:cors,contentType:"application/json",
        body:JSON.stringify({type:"FeatureCollection",features:[{type:"Feature",properties:{NAME:"Testmoor"}}]})});
      const b=q.get("LAYERS")==="Naturschutzgebiete"?png.mitte:q.get("LAYERS")==="Landschaftsschutzgebiete"?png.rechts:png.leer;
      r.fulfill({status:200,headers:cors,contentType:"image/png",body:Buffer.from(b,"base64")}); });
    await page.evaluate(()=>map.setView([52.3,13.2],17,{animate:false}));
    await page.click("#pfBaufeld");   // „Baufeld prüfen“: Puffer beim Zeichnen wählen, „Fertig“ prüft gleich
    await page.selectOption("#msPuffer","300");
    const box=await page.locator("#map").boundingBox(), mx=box.x+box.width/2, my=box.y+box.height/2;
    for(const [dx,dy] of [[-100,-100],[100,-100],[100,100],[-100,100]]) await page.mouse.click(mx+dx,my+dy);
    await page.click("#msFertig");
    await page.waitForSelector("#sbFenster.open",{timeout:20000});
    const t=await page.innerText("#sbInhalt");
    assert.match(t,/Baufeld [\d.]+ m² \([\d,]+ ha\), Puffer 300 m/);
    assert.match(t,/Naturschutzgebiete\s+im Baufeld: Testmoor/);
    assert.match(t,/Landschaftsschutzgebiete\s+im Puffer, (ca\. \d+ m entfernt|angrenzend): Testmoor/);
    assert.match(t,/Nationalparke\s+kein Gebiet in Baufeld und Puffer/);
    assert.match(t,/Raster ca\. \d+ m/);
    assert.deepStrictEqual(fehler,[]);
    await ctx.close();
  } finally { await browser.close(); s.close(); }
});
