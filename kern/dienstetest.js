"use strict";
/* Test der Kartendienste aller Länder (Fenster „Test der Kartendienste“) */
/* ======================= Dienste testen ======================= */
const HAUPTSTADT=Object.fromEntries(Object.entries(LAENDER).map(([k,v])=>[k,v.test]));
function testWms(cfg,ll){ return new Promise(res=>{
  const p=L.CRS.EPSG3857.project(L.latLng(ll[0],ll[1])), r=200, v=cfg.version||"1.1.1";
  const url=cfg.url+(cfg.url.includes("?")?"&":"?")+"SERVICE=WMS&REQUEST=GetMap&VERSION="+v+"&LAYERS="+encodeURIComponent(cfg.layers)+
    "&STYLES="+encodeURIComponent(cfg.styles||"")+"&FORMAT="+encodeURIComponent(cfg.format||"image/png")+"&WIDTH=256&HEIGHT=256&"+(v>="1.3"?"CRS":"SRS")+"=EPSG:3857&BBOX="+[p.x-r,p.y-r,p.x+r,p.y+r].join(",");
  const im=new Image(), t0=performance.now(); let done=false;
  const fin=ok=>{ if(done) return; done=true; res({ok,ms:Math.round(performance.now()-t0)}); };
  im.onload=()=>fin(im.naturalWidth>0); im.onerror=()=>fin(false); setTimeout(()=>fin(false),25000); im.src=url;
});}
let testText="";
$("testBtn").onclick=async e=>{ if(e) e.preventDefault();
  const tb=$("testTable"); $("testModal").style.display="flex";
  const keys=Object.keys(LAENDER).sort((a,b)=>LAENDER[a].name.localeCompare(LAENDER[b].name,"de"));
  tb.innerHTML='<tr><th align="left">Land</th><th align="left">Luftbild</th><th align="left">Flurstücke</th></tr>'+
    keys.map(k=>`<tr style="border-top:1px solid var(--linie)"><td>${LAENDER[k].name}</td><td id="t_${k}_d">…</td><td id="t_${k}_a">${LAENDER[k].alkis?"…":"–"}</td></tr>`).join("");
  const cell=(ok)=>ok?'<span style="color:var(--aktion)">✓ geht</span>':'<span style="color:var(--fehler)">✗ geht nicht</span>';
  const out={};
  await Promise.all(keys.map(async k=>{ const c=LAENDER[k];
    const d=await testWms(c.dop,HAUPTSTADT[k]); $(`t_${k}_d`).innerHTML=cell(d.ok); out[k]={d:d.ok};
    if(c.alkis){ const a=await testWms(c.alkis,HAUPTSTADT[k]); $(`t_${k}_a`).innerHTML=cell(a.ok); out[k].a=a.ok; }
  }));
  testText="Test Kartendienste "+new Date().toLocaleString("de-DE")+"\n"+keys.map(k=>`${LAENDER[k].name}: Luftbild ${out[k].d?"OK":"FEHLER"}`+(LAENDER[k].alkis?`, Flurstücke ${out[k].a?"OK":"FEHLER"}`:"")).join("\n");
};
$("testClose").onclick=()=>$("testModal").style.display="none";
$("testCopy").onclick=async()=>{ try{ await navigator.clipboard.writeText(testText||"Test läuft noch"); status("Ergebnis kopiert.","ok",3000); }catch(e){ status("Kopieren nicht möglich. Text markieren und mit Strg+C kopieren.","err",3000); } };
