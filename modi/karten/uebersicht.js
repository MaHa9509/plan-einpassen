"use strict";
/* Karten: Fenster „Was geht in welchem Bundesland“. Stand je Land aus den Dienst-Tabellen und dem Prüfergebnis der Action
   (lib/laenderstand.js), ohne eigene Abfragen. Der Live-Test ruft für Luftbild und Flurstücke je Land ein kleines Kartenbild
   in der Landeshauptstadt ab. Wird beim ersten Öffnen geladen (Link in modi/karten/ablauf.js). */
const lsFenster=document.createElement("div");
lsFenster.id="lsFenster";
lsFenster.innerHTML=`<div class="lsBox" role="dialog" aria-label="Was geht in welchem Bundesland">
  <div class="lpHead"><span>Was geht in welchem Bundesland</span><button id="lsZu" aria-label="Schließen">✕</button></div>
  <div class="hint" id="lsStand"></div>
  <div class="lpSec">Bundesweit</div><div id="lsBund"></div>
  <div class="lpSec">Je Land</div><div class="lsTabWrap"><table id="lsTab"></table></div>
  <div class="hint">✓ Landesdienst · Ersatz: Esri-Luftbild bzw. bundesweite Daten der BfG · ✗ gestört · – kein Dienst bekannt (bei Denkmalen: Auskunft beim Landesamt für Denkmalpflege). Antippen zeigt Einzelheiten.</div>
  <div class="hint" id="lsDetail"></div>
  <div class="row"><button id="lsLive" class="sec">Luftbild und Flurstücke live testen</button><button id="lsKopie" class="sec fix">Kopieren</button></div>
</div>`;
document.body.appendChild(lsFenster);
const LS_ZEICHEN={ok:"✓",ersatz:"Ersatz",gestoert:"✗",keins:"–",teils:"teils"};
let lsZeilen=[], lsBund=[], lsSp=[];

const lsGeprueft=()=>{ const g=DIENSTSTATUS&&DIENSTSTATUS.geprueft, d=g&&new Date(g.replace(/Z$/,":00Z"));
  return d&&!isNaN(d)?d.toLocaleString("de-DE",{dateStyle:"medium",timeStyle:"short"}):""; };
const lsKnopf=(z,id)=>`<button class="lsZ ls-${z.s}" data-id="${id}" title="${esc(z.text)}">${LS_ZEICHEN[z.s]}${z.live?" live":""}</button>`;

function lsZeichnen(){
  const g=lsGeprueft(), hier=landAt(map.getCenter())||land;
  $("lsStand").textContent=g?`Stand der letzten Prüfung: ${g} (Action „Kartendienste prüfen“, wöchentlich).`:"Prüfergebnis nicht geladen, angezeigt sind die eingetragenen Dienste.";
  $("lsBund").innerHTML=lsBund.map((b,i)=>`<div class="lsBundZ">${lsKnopf(b,"b"+i)}<span>${esc(b.name)}</span></div>`).join("");
  $("lsTab").innerHTML=`<tr><th>Land</th>${lsSp.map(([,n,t])=>`<th title="${t}">${n}</th>`).join("")}</tr>`
    +lsZeilen.map(r=>`<tr class="${r.k===hier?"hier":""}"><td>${esc(r.name)}</td>${lsSp.map(([a])=>`<td>${lsKnopf(r.zellen[a],r.k+"|"+a)}</td>`).join("")}</tr>`).join("");
}
function lsDetail(id){
  let titel, z;
  if(id[0]==="b"){ z=lsBund[+id.slice(1)]; titel="Bundesweit · "+z.name; }
  else { const [k,a]=id.split("|"), r=lsZeilen.find(x=>x.k===k); z=r.zellen[a]; titel=r.name+" · "+lsSp.find(s=>s[0]===a)[2]; }
  const m=z.meldung?` Meldung: ${z.meldung.length>240?z.meldung.slice(0,240)+" …":z.meldung}`:"";
  $("lsDetail").innerHTML=`<b>${esc(titel)}:</b> ${esc(z.text)}${z.recht?" "+esc(z.recht)+".":""}${esc(m)}`;
  lsFenster.querySelectorAll(".lsZ").forEach(b=>b.classList.toggle("sel",b.dataset.id===id));
}
function uebersichtZeigen(){
  lsZeilen=laenderStand(LAENDER,SCHUTZ_LAENDER,DIENSTSTATUS); lsSp=lsSpalten(SCHUTZ_LAENDER); lsBund=bundStand(SCHUTZ_DIENST,DIENSTSTATUS);
  lsZeichnen(); $("lsDetail").textContent="Zelle antippen für Quelle, Rechtsgrundlage und Meldung der Prüfung.";
  lsFenster.classList.add("open");
}
const lsSchliessen=()=>lsFenster.classList.remove("open");
$("lsZu").onclick=lsSchliessen;
lsFenster.onclick=e=>{ if(e.target===lsFenster) lsSchliessen(); const b=e.target.closest(".lsZ"); if(b) lsDetail(b.dataset.id); };
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&lsFenster.classList.contains("open")) lsSchliessen(); });
$("lsKopie").onclick=async()=>{ try{ await navigator.clipboard.writeText(standText(lsZeilen,lsBund,lsGeprueft(),lsSp)); status("Übersicht kopiert.","ok",3000); }
  catch(e){ status("Kopieren nicht möglich.","err",3000); } };

/* Live-Test: ein Kartenbild 256 × 256 px um die Landeshauptstadt (Prüfpunkt test in dienste/laender.js) */
function lsTestWms(cfg,ll){ return new Promise(res=>{
  const p=L.CRS.EPSG3857.project(L.latLng(ll[0],ll[1])), r=200, v=cfg.version||"1.1.1";
  const url=cfg.url+(cfg.url.includes("?")?"&":"?")+"SERVICE=WMS&REQUEST=GetMap&VERSION="+v+"&LAYERS="+encodeURIComponent(cfg.layers)+
    "&STYLES="+encodeURIComponent(cfg.styles||"")+"&FORMAT="+encodeURIComponent(cfg.format||"image/png")+"&WIDTH=256&HEIGHT=256&"+(v>="1.3"?"CRS":"SRS")+"=EPSG:3857&BBOX="+[p.x-r,p.y-r,p.x+r,p.y+r].join(",");
  const im=new Image(), t0=performance.now(); let fertig=false;
  const fin=ok=>{ if(fertig) return; fertig=true; res({ok,ms:Math.round(performance.now()-t0)}); };
  im.onload=()=>fin(im.naturalWidth>0); im.onerror=()=>fin(false); setTimeout(()=>fin(false),25000); im.src=url;
});}
$("lsLive").onclick=async()=>{
  const k=$("lsLive"); k.disabled=true; k.textContent="Test läuft …";
  await Promise.all(lsZeilen.flatMap(r=>["dop","alkis"].map(async a=>{ const cfg=LAENDER[r.k][a]; if(!cfg) return;
    const t=await lsTestWms(cfg,LAENDER[r.k].test), q=cfg.url.replace(/^https?:\/\//,"").split("/")[0];
    r.zellen[a]={...r.zellen[a],live:true,meldung:"",s:t.ok?"ok":a==="dop"?"ersatz":"gestoert",
      text:t.ok?`Live-Test: Bild von ${q} in ${t.ms} ms geladen.`:`Live-Test: kein Bild von ${q}${a==="dop"?", dafür Esri-Luftbild":""}.`};
    lsZeichnen(); })));
  k.disabled=false; k.textContent="Luftbild und Flurstücke live testen";
};
