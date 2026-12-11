"use strict";
/* Ablauftests: kleiner Webserver für das Repo und ein Browser (Playwright) ohne fremde Dienste.
   Aufruf: node --test tests/ablauf/   (braucht playwright mit Chromium, in der Action „Prüfen“ installiert) */
const http=require("node:http"), fs=require("node:fs"), path=require("node:path");
const {chromium}=require("playwright");
const WURZEL=path.join(__dirname,"..","..");
const TYPEN={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".svg":"image/svg+xml",".webmanifest":"application/manifest+json"};

function server(){ return new Promise(ok=>{
  const s=http.createServer((q,r)=>{
    const p=path.join(WURZEL,decodeURIComponent(new URL(q.url,"http://x").pathname).replace(/\/$/,"/index.html"));
    if(!p.startsWith(WURZEL)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){ r.writeHead(404); r.end(); return; }
    r.writeHead(200,{"Content-Type":TYPEN[path.extname(p)]||"application/octet-stream"}); fs.createReadStream(p).pipe(r);
  });
  s.listen(0,"127.0.0.1",()=>ok({s,url:`http://127.0.0.1:${s.address().port}/`}));
}); }

/* Seite öffnen: fremde Adressen (Karten, Suche) werden abgewiesen, Skriptfehler gesammelt */
async function oeffnen(browser,url,opt={}){
  const ctx=await browser.newContext({acceptDownloads:true,viewport:{width:1280,height:800},serviceWorkers:"block",...opt});   // Service Worker nur im App-Test
  const page=await ctx.newPage(), fehler=[];
  page.on("pageerror",e=>fehler.push(e.message));
  const eigen=new URL(url).origin;
  await page.route(u=>u.origin!==eigen,r=>r.abort());   // später angelegte Routen (z. B. nachgestellte Dienste) haben Vorrang
  await page.goto(url);
  await page.waitForFunction(()=>typeof modusAktiv!=="undefined"&&modusAktiv);
  return {ctx,page,fehler};
}

/* Testplan als PNG: weißes Blatt mit Raster und Kreuzen */
async function testplan(page){
  const b64=await page.evaluate(()=>{ const c=document.createElement("canvas"); c.width=800; c.height=600; const x=c.getContext("2d");
    x.fillStyle="#ffffff"; x.fillRect(0,0,800,600); x.strokeStyle="#000000"; x.lineWidth=3;
    for(let i=0;i<=800;i+=100){ x.beginPath(); x.moveTo(i,0); x.lineTo(i,600); x.stroke(); }
    for(let i=0;i<=600;i+=100){ x.beginPath(); x.moveTo(0,i); x.lineTo(800,i); x.stroke(); }
    return c.toDataURL("image/png").split(",")[1]; });
  return {name:"testplan.png",mimeType:"image/png",buffer:Buffer.from(b64,"base64")};
}

/* Bildschirmpunkt einer Stelle im Plan (Bildpixel) */
const planPunkt=(page,x,y)=>page.evaluate(([x,y])=>{ const ll=unW(planFwd()([x,y])), p=map.latLngToContainerPoint(ll), r=$("map").getBoundingClientRect();
  return {x:r.left+p.x,y:r.top+p.y}; },[x,y]);

async function download(page,klick){ const [d]=await Promise.all([page.waitForEvent("download"),klick()]);
  return {name:d.suggestedFilename(),daten:fs.readFileSync(await d.path())}; }

module.exports={chromium,server,oeffnen,testplan,planPunkt,download};
