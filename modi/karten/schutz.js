"use strict";
/* Karten: Schutzgebiete des BfN (dienste/schutzgebiete.js) ein- und ausschalten, Klick zeigt Name, Kategorie und Rechtsgrundlage.
   Nur Anzeige zur Orientierung. Das Prüfergebnis der Action (dienste/status.json, „schutz“) ersetzt umbenannte Ebenen. */
map.createPane("schutz").style.zIndex=430;   // über der Grundkarte, unter Straßen (440) und Bahn (450)
const SCHUTZ_KEY="ubue_schutz";
let schutzAn=SCHUTZ_DIENST.kategorien.filter(k=>k.start).map(k=>k.id), schutzEbene=null;
try{ const a=JSON.parse(localStorage.getItem(SCHUTZ_KEY)); if(Array.isArray(a)) schutzAn=a; }catch(e){}

/* Kategorie mit dem Stand der letzten Prüfung (umbenannte Ebene, gestört) */
function schutzKat(k){
  const st=DIENSTSTATUS&&DIENSTSTATUS.schutz&&DIENSTSTATUS.schutz.kategorien&&DIENSTSTATUS.schutz.kategorien[k.id];
  return {...k,layers:st&&st.ok&&st.layers?st.layers:k.layers,gestoert:st&&!st.ok?(st.meldung||"gestört"):""};
}
const schutzInfoFormat=()=>(DIENSTSTATUS&&DIENSTSTATUS.schutz&&DIENSTSTATUS.schutz.info)||SCHUTZ_DIENST.info;
const schutzAktiv=()=>SCHUTZ_DIENST.kategorien.map(schutzKat).filter(k=>schutzAn.includes(k.id)&&!k.gestoert);

const schutzAbschnitt=document.createElement("div");
schutzAbschnitt.id="schutzAbschnitt";
function schutzListe(){
  const leg=l=>`${SCHUTZ_DIENST.url}?SERVICE=WMS&REQUEST=GetLegendGraphic&VERSION=1.3.0&FORMAT=image/png&SLD_VERSION=1.1.0&LAYER=${encodeURIComponent(l)}`;
  schutzAbschnitt.innerHTML=`<h2>Schutzgebiete</h2>`+[...SCHUTZ_DIENST.kategorien].reverse().map(schutzKat).map(k=>`
    <label class="chk"><input type="checkbox" data-schutz="${k.id}" ${schutzAn.includes(k.id)?"checked":""} ${k.gestoert?"disabled":""}>
    <img class="schutzLeg" alt="" src="${leg(k.layers)}" onerror="this.style.visibility='hidden'">
    <span>${k.name}<br><span class="hint">${k.gestoert?"Dienst gerade gestört":k.recht}</span></span></label>`).join("")+
    `<div class="hint">Quelle: ${SCHUTZ_DIENST.quelle}. Klick in ein Gebiet zeigt Name und Rechtsgrundlage.
    Nur zur Orientierung, maßgeblich sind die Schutzgebietsverordnungen und die Daten der Länder.</div>`;
}
schutzAbschnitt.addEventListener("change",e=>{
  const id=e.target.dataset.schutz; if(!id) return;
  schutzAn=schutzAn.filter(x=>x!==id); if(e.target.checked) schutzAn.push(id);
  try{ localStorage.setItem(SCHUTZ_KEY,JSON.stringify(schutzAn)); }catch(x){}
  schutzZeigen(true);
});

/* Eine WMS-Ebene mit allen eingeschalteten Kategorien in Zeichenreihenfolge */
function schutzZeigen(an){
  const ks=an?schutzAktiv():[], layers=ks.map(k=>k.layers).join(",");
  if(!layers){ if(schutzEbene){ map.removeLayer(schutzEbene); schutzEbene=null; } return; }
  if(schutzEbene){ schutzEbene.setParams({layers}); if(!map.hasLayer(schutzEbene)) schutzEbene.addTo(map); return; }
  schutzEbene=L.tileLayer.wms(SCHUTZ_DIENST.url,{layers,format:"image/png",transparent:true,version:SCHUTZ_DIENST.version,pane:"schutz",
    opacity:.75,maxZoom:22,attribution:SCHUTZ_DIENST.attribution}).addTo(map);
}

/* Klick: je eingeschalteter Kategorie GetFeatureInfo; die Gleis-Info hat Vorrang, wenn sie ein Gleis gefunden hat */
map.on("click",async e=>{
  if(modusAktiv!=="karten"||!schutzEbene) return;
  if(giActive()&&await GI.klick) return;
  const ks=schutzAktiv(), p=map.options.crs.project(e.latlng), res=2*Math.PI*6378137/(256*2**map.getZoom());
  let fehler=0;
  const treffer=(await Promise.all(ks.map(async k=>{
    try{ const r=await fetch(schutzInfoUrl(SCHUTZ_DIENST.url,k.layers,p.x,p.y,res,schutzInfoFormat(),SCHUTZ_DIENST.version));
      if(!r.ok) throw new Error(r.status);
      return schutzInfoLesen(await r.text()).map(f=>({k,...schutzName(f)})); }
    catch(x){ fehler++; return []; }
  }))).flat();
  if(!treffer.length&&!fehler){ status("Hier liegt keines der eingeschalteten Schutzgebiete.","info",3500); return; }
  const zeilen=treffer.reverse().map(t=>`<div class="schutzTreffer"><b>${esc(t.name||"(ohne Namen)")}</b>${t.kennung?` <span class="hint">${esc(t.kennung)}</span>`:""}
    <br>${esc(t.k.name)} · ${esc(t.k.recht)}</div>`).join("");
  const html=`<div class="gih">Schutzgebiete hier</div>${zeilen}`+
    (fehler?`<div class="hint">${fehler===ks.length?"Der Dienst gibt die Gebietsnamen nicht an den Browser heraus. Welche Gebiete hier liegen, zeigen die Farben und die Legende im Seitenfeld."
      :"Einige Kategorien konnten nicht abgefragt werden."}</div>`:"")+
    `<div class="gif">Quelle: ${esc(SCHUTZ_DIENST.quelle)}. Nur zur Orientierung, maßgeblich sind die Verordnungen.</div>`;
  L.popup({maxWidth:isMob()?270:340,className:"gipop"}).setLatLng(e.latlng).setContent(html).openOn(map);
});
