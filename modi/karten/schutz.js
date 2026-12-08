"use strict";
/* Karten: Schutzgebiete und Restriktionen (dienste/schutzgebiete.js) in aufklappbaren Gruppen, eine WMS-Ebene je Dienst.
   Klick zeigt Name, Kategorie und Rechtsgrundlage. Nur Anzeige zur Orientierung.
   Das Prüfergebnis der Action (dienste/status.json, „schutz“) ersetzt umbenannte Ebenen und sperrt gestörte. */
map.createPane("schutz").style.zIndex=430;   // über der Grundkarte, unter Straßen (440) und Bahn (450)
const SCHUTZ_KEY="ubue_schutz", SD=SCHUTZ_DIENST;
let schutzAn=SD.kategorien.filter(k=>k.start).map(k=>k.id);
const schutzEbenen={};   // Dienst-ID → L.tileLayer.wms
try{ const a=JSON.parse(localStorage.getItem(SCHUTZ_KEY)); if(Array.isArray(a)) schutzAn=a; }catch(e){}

const schutzStatus=()=>(DIENSTSTATUS&&DIENSTSTATUS.schutz)||{};
/* Kategorie mit dem Stand der letzten Prüfung (umbenannte Ebene, gestört) */
function schutzKat(k){
  const st=(schutzStatus().kategorien||{})[k.id];
  return {...k,layers:st&&st.ok&&st.layers?st.layers:k.layers,gestoert:st&&!st.ok?(st.meldung||"gestört"):""};
}
const schutzInfoFormat=d=>((schutzStatus().dienste||{})[d]||{}).info||SD.dienste[d].info;
const schutzAktiv=()=>SD.kategorien.map(schutzKat).filter(k=>schutzAn.includes(k.id)&&!k.gestoert);

const schutzAbschnitt=document.createElement("div");
schutzAbschnitt.id="schutzAbschnitt";
function schutzListe(){
  const offen=new Set([...schutzAbschnitt.querySelectorAll("details[open]")].map(d=>d.dataset.g));
  const leg=k=>`${SD.dienste[k.dienst].url}?SERVICE=WMS&REQUEST=GetLegendGraphic&VERSION=1.3.0&FORMAT=image/png&SLD_VERSION=1.1.0&LAYER=${encodeURIComponent(k.layers)}`;
  const zeile=k=>`<label class="chk"><input type="checkbox" data-schutz="${k.id}" ${schutzAn.includes(k.id)?"checked":""} ${k.gestoert?"disabled":""}>
    <img class="schutzLeg" alt="" src="${leg(k)}" onerror="this.style.visibility='hidden'">
    <span>${k.name}<br><span class="hint">${k.gestoert?"Dienst gerade gestört":k.recht}</span></span></label>`;
  schutzAbschnitt.innerHTML=`<h2>Schutzgebiete und Restriktionen</h2>`+SD.gruppen.map(g=>{
    const ks=SD.kategorien.filter(k=>k.gruppe===g.id).reverse().map(schutzKat), n=ks.filter(k=>schutzAn.includes(k.id)).length;
    const quellen=[...new Set(ks.map(k=>SD.dienste[k.dienst].quelle))];
    return `<details data-g="${g.id}" ${offen.size?(offen.has(g.id)?"open":""):(g.offen?"open":"")}>
      <summary>${g.name}${n?` <span class="schutzZahl">${n}</span>`:""}</summary>${ks.map(zeile).join("")}
      ${g.hinweis?`<div class="hint">${g.hinweis}</div>`:""}${quellen.length?`<div class="hint">Quelle: ${quellen.join("; ")}.</div>`:""}</details>`;
  }).join("")+`<div class="hint">Klick in ein Gebiet zeigt Name und Rechtsgrundlage. Nur zur Orientierung, maßgeblich sind die Verordnungen und die Daten der Länder.</div>`;
}
schutzAbschnitt.addEventListener("change",e=>{
  const id=e.target.dataset.schutz; if(!id) return;
  schutzAn=schutzAn.filter(x=>x!==id); if(e.target.checked) schutzAn.push(id);
  try{ localStorage.setItem(SCHUTZ_KEY,JSON.stringify(schutzAn)); }catch(x){}
  schutzZeigen(true); schutzListe();
});

/* Je Dienst eine WMS-Ebene mit allen eingeschalteten Kategorien in Zeichenreihenfolge */
function schutzZeigen(an){
  const ks=an?schutzAktiv():[];
  for(const [d,c] of Object.entries(SD.dienste)){
    const layers=ks.filter(k=>k.dienst===d).map(k=>k.layers).join(","), e=schutzEbenen[d];
    if(!layers){ if(e) map.removeLayer(e); delete schutzEbenen[d]; continue; }
    if(e){ e.setParams({layers}); continue; }
    schutzEbenen[d]=L.tileLayer.wms(c.url,{layers,format:"image/png",transparent:true,version:c.version,pane:"schutz",
      zIndex:c.z,opacity:c.opacity,maxZoom:22,attribution:c.attribution}).addTo(map);
  }
}

/* Klick: je eingeschalteter Kategorie GetFeatureInfo; die Gleis-Info hat Vorrang, wenn sie ein Gleis gefunden hat */
map.on("click",async e=>{
  if(modusAktiv!=="karten"||!Object.keys(schutzEbenen).length) return;
  if(giActive()&&await GI.klick) return;
  const ks=schutzAktiv(), p=map.options.crs.project(e.latlng), res=2*Math.PI*6378137/(256*2**map.getZoom());
  let fehler=0;
  const treffer=(await Promise.all(ks.map(async k=>{
    const d=SD.dienste[k.dienst];
    try{ const r=await fetch(schutzInfoUrl(d.url,k.layers,p.x,p.y,res,schutzInfoFormat(k.dienst),d.version));
      if(!r.ok) throw new Error(r.status);
      return schutzInfoLesen(await r.text()).map(f=>({k,...schutzName(f)})); }
    catch(x){ fehler++; return []; }
  }))).flat();
  if(!treffer.length&&!fehler){ status("Hier liegt keines der eingeschalteten Gebiete.","info",3500); return; }
  const zeilen=treffer.reverse().map(t=>`<div class="schutzTreffer"><b>${esc(t.name||t.k.name)}</b>${t.kennung?` <span class="hint">${esc(t.kennung)}</span>`:""}
    <br>${t.name?esc(t.k.name)+" · ":""}${esc(t.k.recht)}</div>`).join("");
  const quellen=[...new Set((treffer.length?treffer.map(t=>t.k):ks).map(k=>SD.dienste[k.dienst].quelle))].map(esc).join("; ");
  const html=`<div class="gih">Gebiete hier</div>${zeilen}`+
    (fehler?`<div class="hint">${fehler===ks.length?"Die Dienste geben die Gebietsnamen nicht an den Browser heraus. Welche Gebiete hier liegen, zeigen die Farben und die Legende im Seitenfeld."
      :"Einige Kategorien konnten nicht abgefragt werden."}</div>`:"")+
    `<div class="gif">Quelle: ${quellen}. Nur zur Orientierung, maßgeblich sind die Verordnungen.</div>`;
  L.popup({maxWidth:isMob()?270:340,className:"gipop"}).setLatLng(e.latlng).setContent(html).openOn(map);
});
