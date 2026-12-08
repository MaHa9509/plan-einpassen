"use strict";
/* Lärmmessung nach AVV Baulärm: Entfernungskorrektur, energetische Summe, Richtwerte, Ergebnisse je Immissionsort.
   Reine Funktionen ohne Karte; Abstände kommen über eine Funktion dist(a,b) in Metern herein. Tests: tests/laerm.test.js */

/* Immissionsrichtwerte nach AVV Baulärm Nr. 3.1.1, dB(A) tags / nachts */
const LAERM_RICHTWERTE=[
  ["–",null,null],
  ["a) Gewerbe",70,70],
  ["b) vorw. gewerblich",65,50],
  ["c) gemischt",60,45],
  ["d) vorw. Wohnen",55,40],
  ["e) ausschl. Wohnen",50,35],
  ["f) Kur/Krankenhaus",45,35]
];

/* Zahl aus Eingabe ("72,4" oder "72.4"), sonst null */
function laermZahl(v){ const x=parseFloat(String(v??"").replace(",",".")); return isNaN(x)?null:x; }

/* Entfernungskorrektur ΔL = k·lg(sI/sM); k = 20 Punktquelle, 10 Linienquelle */
function laermKorrektur(k,sI,sM){ return sI>0&&sM>0?k*Math.log10(sI/sM):null; }

/* Energetische Summe L = 10·lg Σ 10^(Li/10); leere Liste → null */
function laermSumme(pegel){
  const v=pegel.filter(x=>x!=null&&isFinite(x));
  return v.length?10*Math.log10(v.reduce((t,x)=>t+10**(x/10),0)):null;
}

/* Immissionsrichtwert für Gebiet (Index in LAERM_RICHTWERTE) und Zeit ("tag"/"nacht") */
function laermRichtwert(gebiet,zeit){ const r=LAERM_RICHTWERTE[gebiet||0]||LAERM_RICHTWERTE[0]; return r[1]==null?null:(zeit==="nacht"?r[2]:r[1]); }

function laermNaechster(pts,p,typ,dist){ let best=null,d=Infinity; pts.filter(q=>q.type===typ).forEach(q=>{ const x=dist(p,q); if(x<d){ d=x; best=q; } }); return best; }

/* Ergebnisse je Immissionsort: Anteile je Maschine, Summe, lauteste Maschine, Richtwert und Überschreitung */
function laermErgebnisse(S,dist){
  const byId=id=>S.pts.find(p=>p.id===id), ms=S.pts.filter(p=>p.type==="A");
  return S.pts.filter(p=>p.type==="I").map(i=>{
    const parts=ms.map(a=>{
      const m=byId(a.mp), sI=dist(a,i), sM=m?dist(a,m):null, dL=laermKorrektur(S.k,sI,sM), lm=laermZahl(a.lm);
      return {a,m,sI,sM,dL,lm,li:lm!=null&&dL!=null?lm-dL:null};
    });
    const val=parts.filter(x=>x.li!=null), sum=laermSumme(val.map(x=>x.li));
    const top=val.length?val.reduce((u,x)=>x.li>u.li?x:u):null, irw=laermRichtwert(i.gebiet,i.zeit);
    return {i,parts,sum,top,incomplete:val.length<parts.length,irw,ue:sum!=null&&irw!=null?sum-irw:null};
  });
}

/* Alte Projekte (v1: Pegel am Messort, Quelle je Punkt) auf v2 (Messort und Pegel je Maschine) umstellen */
function laermMigrieren(S,dist){
  if(S.v===2) return S;
  const byId=id=>S.pts.find(p=>p.id===id);
  S.pts.filter(p=>p.type==="M").forEach(m=>{ const a=byId(m.src); if(a&&a.mp==null){ a.mp=m.id; if(!a.lm) a.lm=m.lm??""; } });
  S.pts.filter(p=>p.type==="A").forEach(a=>{ if(a.mp==null){ const m=laermNaechster(S.pts,a,"M",dist); a.mp=m?m.id:null; if(!a.lm) a.lm=m?(m.lm??""):""; } });
  S.v=2; return S;
}

if(typeof module!=="undefined") module.exports={LAERM_RICHTWERTE,laermZahl,laermKorrektur,laermSumme,laermRichtwert,laermNaechster,laermErgebnisse,laermMigrieren};
