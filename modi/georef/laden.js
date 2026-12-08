"use strict";
/* Georeferenzierung: Plan laden (Bild, PDF, Projekt), Ausschnitt wählen */
/* ======================= Laden ======================= */
const CROP_LOAD={title:"Kartenausschnitt wählen",hint:"Mit der Maus ein Rechteck um den Teil ziehen, der eingepasst werden soll. Tipp: Rand, Legende oder Maßstabsleiste ruhig behalten, wenn sie beim Einpassen helfen. Beim Speichern lässt sich später noch zuschneiden.",all:"Ganzes Blatt verwenden",ok:"Ausschnitt übernehmen"};
function cropDialog(first,pdf,renderPage,opt=CROP_LOAD){ return new Promise(resolve=>{
  $("cropTitle").textContent=opt.title; $("cropHint").textContent=opt.hint; $("cropAll").textContent=opt.all; $("cropOk").textContent=opt.ok;
  const m=$("cropModal"), cv=$("cropCv"), ok=$("cropOk"), ctx=cv.getContext("2d");
  let full=first, s=1, rect=null, start=null, page=1;
  function setup(){ s=Math.min(innerWidth*0.85/full.width,innerHeight*0.68/full.height,1);
    cv.width=Math.round(full.width*s); cv.height=Math.round(full.height*s);
    rect=opt.init?{x:opt.init.x*s,y:opt.init.y*s,w:opt.init.w*s,h:opt.init.h*s}:null; ok.disabled=!rect; draw(); }
  function draw(){
    ctx.clearRect(0,0,cv.width,cv.height); ctx.drawImage(full,0,0,cv.width,cv.height);
    if(rect){ ctx.fillStyle="rgba(0,0,0,.45)"; ctx.beginPath(); ctx.rect(0,0,cv.width,cv.height); ctx.rect(rect.x,rect.y,rect.w,rect.h); ctx.fill("evenodd");
      ctx.strokeStyle=farbe("marke-plan"); ctx.lineWidth=2; ctx.strokeRect(rect.x,rect.y,rect.w,rect.h); }
  }
  if(pdf&&pdf.numPages>1){
    $("pageRow").style.display="block";
    $("pageSel").innerHTML=Array.from({length:pdf.numPages},(_,i)=>`<option value="${i+1}">${i+1} von ${pdf.numPages}</option>`).join("");
    $("pageSel").onchange=async()=>{ page=+$("pageSel").value; full=await renderPage(page); setup(); };
  } else $("pageRow").style.display="none";
  const pos=e=>{ const b=cv.getBoundingClientRect(); return [Math.max(0,Math.min(cv.width,e.clientX-b.left)),Math.max(0,Math.min(cv.height,e.clientY-b.top))]; };
  cv.onpointerdown=e=>{ start=pos(e); rect=null; cv.setPointerCapture(e.pointerId); draw(); };
  cv.onpointermove=e=>{ if(!start) return; const p=pos(e);
    rect={x:Math.min(start[0],p[0]),y:Math.min(start[1],p[1]),w:Math.abs(p[0]-start[0]),h:Math.abs(p[1]-start[1])}; draw(); };
  cv.onpointerup=()=>{ start=null; ok.disabled=!(rect&&rect.w>10&&rect.h>10); };
  const finish=c=>{ m.style.display="none"; cv.onpointerdown=cv.onpointermove=cv.onpointerup=null; resolve({canvas:c,page,rect:c===full?null:fullRect}); };
  let fullRect=null;
  $("cropAll").onclick=()=>finish(full);
  ok.onclick=()=>{ const x=Math.round(rect.x/s), y=Math.round(rect.y/s);
    const w=Math.min(full.width-x,Math.round(rect.w/s)), h=Math.min(full.height-y,Math.round(rect.h/s));
    fullRect={x,y,w,h};
    const out=document.createElement("canvas"); out.width=w; out.height=h; out.getContext("2d").drawImage(full,x,y,w,h,0,0,w,h); finish(out); };
  setup(); m.style.display="flex";
});}

let saveRect=null; // Bereich im Plan (Pixel), der gespeichert wird; null = ganzer Plan
const saveLayer=L.layerGroup().addTo(map);
function updateSaveInfo(){ $("saveInfo").textContent=saveRect?"Ausschnitt (gestrichelt)":"ganzer Plan"; $("saveCropReset").style.display=saveRect?"":"none"; if(src&&corners.length) redraw(); }
function saveR(){ return saveRect||{x:0,y:0,w:src.w,h:src.h}; }
function saveRectPts(){ const r=saveR(); return [[r.x,r.y],[r.x+r.w,r.y],[r.x+r.w,r.y+r.h],[r.x,r.y+r.h]]; }
$("saveCropBtn").onclick=async()=>{
  if(!src) return;
  const res=await cropDialog(src.canvas,null,null,{title:"Bereich zum Speichern wählen",
    hint:"Rechteck um den Teil ziehen, der gespeichert werden soll (z. B. ohne Legende und Rand). Die Einpassung bleibt unverändert.",
    all:"Ganzen Plan speichern",ok:"Diesen Bereich speichern",init:saveRect});
  saveRect=res.rect; updateSaveInfo();
  status(saveRect?"Gespeichert wird nur der gestrichelte Bereich.":"Gespeichert wird der ganze Plan.","ok",4000);
};
$("saveCropReset").onclick=()=>{ saveRect=null; updateSaveInfo(); };
function whiteCanvas(base){
  const thr=255-(+$("whiteThr").value)*2, soft=20;          // ab thr = ganz durchsichtig, darunter weicher Übergang
  const c=document.createElement("canvas"); c.width=base.width; c.height=base.height;
  const ctx=c.getContext("2d"); ctx.drawImage(base,0,0);
  const id=ctx.getImageData(0,0,c.width,c.height), d=id.data;
  for(let i=0;i<d.length;i+=4){
    const m=Math.min(d[i],d[i+1],d[i+2]);
    if(m>=thr) d[i+3]=0;
    else if(m>thr-soft) d[i+3]=Math.round(d[i+3]*(thr-m)/soft);
  }
  ctx.putImageData(id,0,0); return c;
}
let whiteTimer=null;
async function applyWhite(){
  if(!src) return;
  $("whiteRow").style.display=$("whiteOn").checked?"":"none";
  src.canvas=$("whiteOn").checked?whiteCanvas(src.base):src.base;
  await setPlanCanvas(src.canvas);
}
$("whiteOn").onchange=e=>{ applyWhite(); e.target.blur(); };
$("whiteThr").oninput=()=>{ clearTimeout(whiteTimer); whiteTimer=setTimeout(applyWhite,150); };
async function setPlanCanvas(canvas){
  const url=await new Promise(r=>canvas.toBlob(b=>r(URL.createObjectURL(b)),"image/png"));
  [img].forEach(el=>{ el.src=url; el.width=canvas.width; el.height=canvas.height; });
  srcCache={}; warpPrevKey=null; if(corners.length) redraw();
}
function resetState(){ fitDone=false; savedOnce=false; pin=null; if(pinMode) setPinMode(false); updatePinUi(); saveRect=null; updateSaveInfo(); hist=[]; gcps=[]; pending=null; planVisible=true; if(gcpMode) setGcpMode(false); renderGcpList(); }

async function loadFile(f){ AS.off=false;
  if(/\.json$/i.test(f.name)) return loadProject(f);
  status("Lade Plan …","info");
  try{
    let canvas, dpi=null, pdf=null, renderPage=null;
    if(f.type==="application/pdf"||/\.pdf$/i.test(f.name)){
      pdf=await (await pdfjsLaden()).getDocument({data:await f.arrayBuffer()}).promise;
      let scaleUsed=1;
      renderPage=async n=>{
        const page=await pdf.getPage(n), v1=page.getViewport({scale:1});
        scaleUsed=Math.min(6,(TOUCH?3500:4500)/Math.max(v1.width,v1.height));
        const vp=page.getViewport({scale:scaleUsed}), c=document.createElement("canvas");
        c.width=Math.round(vp.width); c.height=Math.round(vp.height);
        const ctx=c.getContext("2d"); ctx.fillStyle=farbe("weiss"); ctx.fillRect(0,0,c.width,c.height);
        await page.render({canvasContext:ctx,viewport:vp}).promise; return c;
      };
      canvas=await renderPage(1); dpi=()=>Math.round(72*scaleUsed*10)/10;
    } else {
      const bmp=await createImageBitmap(f), sc=Math.min(1,MAXPX/Math.max(bmp.width,bmp.height));
      canvas=document.createElement("canvas"); canvas.width=Math.round(bmp.width*sc); canvas.height=Math.round(bmp.height*sc);
      canvas.getContext("2d").drawImage(bmp,0,0,canvas.width,canvas.height);
      const m=f.name.match(/(\d{2,4})\s*dpi/i); if(m) dpi=+m[1]*sc;
    }
    status("Bitte Kartenausschnitt wählen …","info");
    const res=await cropDialog(canvas,pdf,renderPage);
    const finalDpi=typeof dpi==="function"?dpi():dpi;
    src={canvas:res.canvas,base:res.canvas,w:res.canvas.width,h:res.canvas.height,name:f.name.replace(/\.[^.]+$/,""),dpi:finalDpi};
    $("dpi").value=finalDpi?String(+finalDpi.toFixed(1)):"";
    await applyWhite();
    resetState();
    const size=map.getSize(); let wpx=size.x*0.6, hpx=wpx*src.h/src.w;
    if(hpx>size.y*0.7){ hpx=size.y*0.7; wpx=hpx*src.w/src.h; }
    const cx=size.x/2, cy=size.y/2;
    corners=[[cx-wpx/2,cy-hpx/2],[cx+wpx/2,cy-hpx/2],[cx+wpx/2,cy+hpx/2],[cx-wpx/2,cy+hpx/2]].map(p=>map.containerPointToLatLng(L.point(p[0],p[1])));
    buildHandles(); redraw(); openStep(2);
    if(map.getZoom()>=12) reverseGeocode(map.getCenter());
    status(map.getZoom()<14?"Plan geladen. Tipp: Erst nah an den Ort zoomen, dann den Plan neu laden.":"Plan geladen. Jetzt einpassen.","ok",7000);
  }catch(e){ console.error(e); status("Datei konnte nicht gelesen werden. Bitte als JPG, PNG oder PDF speichern.","err",8000); }
}
$("file").onchange=e=>{ const f=e.target.files[0]; if(f) loadFile(f); e.target.value=""; };
$("fileMob").onchange=$("file").onchange;

let dragDepth=0;
window.addEventListener("dragenter",e=>{ e.preventDefault(); dragDepth++; $("dropHint").style.display="flex"; });
window.addEventListener("dragleave",e=>{ dragDepth--; if(dragDepth<=0){ dragDepth=0; $("dropHint").style.display="none"; } });
window.addEventListener("dragover",e=>e.preventDefault());
window.addEventListener("drop",e=>{ e.preventDefault(); dragDepth=0; $("dropHint").style.display="none";
  const f=e.dataTransfer.files[0], m=MODI[modusAktiv]; if(f) (m&&m.datei?m.datei:loadFile)(f); });
