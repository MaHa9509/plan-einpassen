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
  if(k.dienst==="laender"){ const a=schutzLaenderAbdeckung(k.art), l=schutzLaenderLegende(k.art);
    return {...k,gestoert:a.n?"":"noch in keinem Land verfügbar",abdeckung:a.text,legende:l&&l.url,legendeLand:l&&l.land}; }
  const st=(schutzStatus().kategorien||{})[k.id];
  return {...k,layers:st&&st.ok&&st.layers?st.layers:k.layers,gestoert:st&&!st.ok?(st.meldung||"gestört"):""};
}
const schutzInfoFormat=d=>((schutzStatus().dienste||{})[d]||{}).info||SD.dienste[d].info;
const schutzUrl=d=>((schutzStatus().dienste||{})[d]||{}).url||SD.dienste[d].url;   // Ausweich-Adresse aus der Prüfung
const schutzAktiv=()=>SD.kategorien.map(schutzKat).filter(k=>schutzAn.includes(k.id)&&!k.gestoert);

const schutzAbschnitt=document.createElement("div");
schutzAbschnitt.id="schutzAbschnitt";
/* Legende einer Kategorie: Bild des Landes (Länder-Kategorien) oder GetLegendGraphic des Dienstes; auch für modi/karten/legende.js */
const schutzLegUrl=k=>k.legende||(k.dienst==="laender"?"":`${schutzUrl(k.dienst)}?SERVICE=WMS&REQUEST=GetLegendGraphic&VERSION=1.3.0&FORMAT=image/png&SLD_VERSION=1.1.0&LAYER=${encodeURIComponent(k.layers.split(",")[0])}`);
/* Gruppen als Reiter (Natur, Wasser, Boden, Denkmal) mit Zahl der eingeschalteten; je Kategorie eine kompakte Zeile,
   Rechtsgrundlage und Abdeckung nur bei eingeschalteten */
let schutzReiter=SD.gruppen[0].id;
function schutzListe(){
  const zeile=k=>{ const an=schutzAn.includes(k.id), u=schutzLegUrl(k);
    return `<label class="chk"><input type="checkbox" data-schutz="${k.id}" ${an?"checked":""} ${k.gestoert?"disabled":""}>
    ${u?`<img class="schutzLeg" alt="" src="${u}" onerror="this.outerHTML='<span class=schutzLeg></span>'">`:'<span class="schutzLeg"></span>'}
    <span>${k.name}${an||k.gestoert?`<br><span class="hint">${k.recht}${k.abdeckung?" · "+k.abdeckung:""}${k.gestoert&&k.dienst!=="laender"?" · Dienst gerade gestört":k.gestoert?" · "+k.gestoert:""}</span>`:""}
    ${k.legende&&an?`<img class="schutzLegVoll" alt="Legende ${esc(k.legendeLand)}" src="${k.legende}" onerror="this.remove()">`:""}</span></label>`; };
  const g=SD.gruppen.find(x=>x.id===schutzReiter)||SD.gruppen[0];
  const ks=SD.kategorien.filter(k=>k.gruppe===g.id).reverse().map(schutzKat).filter(k=>!(k.dienst==="laender"&&k.gestoert));   // Länder-Kategorie erst zeigen, wenn ein Land sie hat
  const quellen=[...new Set(ks.flatMap(k=>[SD.dienste[k.dienst].quelle].concat(k.dienst==="laender"&&/über/.test(k.abdeckung)?[SL.bund[k.art].quelle]:[])))];
  const reiter=SD.gruppen.map(x=>{ const n=SD.kategorien.filter(k=>k.gruppe===x.id&&schutzAn.includes(k.id)).length;
    return `<button class="schutzTab${x.id===g.id?" sel":""}" data-reiter="${x.id}">${x.name}${n?` <span class="schutzZahl">${n}</span>`:""}</button>`; }).join("");
  const frei=ks.filter(k=>!k.gestoert), nAn=frei.filter(k=>schutzAn.includes(k.id)).length;   // Kästchen „Alle“: an, aus oder teils
  schutzAbschnitt.innerHTML=`<div class="schutzReiter" role="tablist">${reiter}</div>
    ${frei.length>1?`<label class="chk schutzAlle"><input type="checkbox" data-schutz-gruppe="${g.id}" ${nAn===frei.length?"checked":""}><span class="schutzLeg"></span><span>Alle in ${g.name}</span></label>`:""}${ks.map(zeile).join("")}
    ${g.hinweis?`<div class="hint">${g.hinweis}</div>`:""}${g.id==="denkmal"?schutzDenkmalliste():""}${quellen.length?`<div class="hint">Quelle: ${quellen.join("; ")}.</div>`:""}
    <div class="row schutzFuss">${schutzAn.length?`<a href="#" class="link" data-schutz-aus>Alle ausschalten</a>`:""}</div>
    <div class="hint">Klick in ein Gebiet zeigt Name und Rechtsgrundlage. Nur zur Orientierung, maßgeblich sind die Verordnungen und die Daten der Länder.</div>`;
  const alle=schutzAbschnitt.querySelector("[data-schutz-gruppe]"); if(alle) alle.indeterminate=nAn>0&&nAn<frei.length;
}
schutzAbschnitt.addEventListener("click",e=>{
  const t=e.target.closest("[data-reiter]"); if(t){ schutzReiter=t.dataset.reiter; schutzListe(); return; }
  if(e.target.closest("[data-schutz-aus]")){ e.preventDefault(); schutzAn=[]; try{ localStorage.setItem(SCHUTZ_KEY,"[]"); }catch(x){} schutzZeigen(true); schutzListe(); }
});
schutzAbschnitt.addEventListener("change",e=>{
  const id=e.target.dataset.schutz, gr=e.target.dataset.schutzGruppe; if(!id&&!gr) return;
  const ids=gr?SD.kategorien.filter(k=>k.gruppe===gr).map(schutzKat).filter(k=>!k.gestoert).map(k=>k.id):[id];   // ganzes Schutzgut oder eine Kategorie
  schutzAn=schutzAn.filter(x=>!ids.includes(x)); if(e.target.checked) schutzAn.push(...ids);
  try{ localStorage.setItem(SCHUTZ_KEY,JSON.stringify(schutzAn)); }catch(x){}
  schutzZeigen(true); schutzListe();
});

/* Lädt ein Dienst in diesem Browser keine einzige Kachel: Meldung statt leerer Karte (einmal je Dienst) */
function schutzLadefehler(l,name){ let ok=0,err=0,gemeldet=false;
  l.on("tileload",()=>ok++);
  l.on("tileerror",()=>{ if(++err>=4&&!ok&&!gemeldet){ gemeldet=true;
    status(`Laden der Schutzgebiete (${name}) in diesem Browser nicht möglich. Später noch einmal oder einen anderen Browser versuchen.`,"warn",9000); } });
  return l;
}
/* Je Dienst eine WMS-Ebene mit allen eingeschalteten Kategorien in Zeichenreihenfolge */
function schutzZeigen(an){
  const ks=an?schutzAktiv():[];
  schutzLaenderZeigen(ks.filter(k=>k.dienst==="laender").map(k=>k.art));
  for(const [d,c] of Object.entries(SD.dienste)){
    if(!c.url) continue;
    const layers=ks.filter(k=>k.dienst===d).map(k=>k.layers).join(","), e=schutzEbenen[d];
    if(!layers){ if(e) map.removeLayer(e); delete schutzEbenen[d]; continue; }
    if(e){ e.setParams({layers}); continue; }
    schutzEbenen[d]=schutzLadefehler(L.tileLayer.wms(schutzUrl(d),{layers,format:"image/png",transparent:true,version:c.version,pane:"schutz",
      zIndex:c.z,opacity:c.opacity,maxZoom:22,attribution:c.attribution}),(c.quelle.match(/\(([^)]+)\)/)||[,d.toUpperCase()])[1]).addTo(map);
  }
}

/* Wasserschutzgebiet: Stand, Verordnung mit Datum und Link, Behörde (lib/schutz.js); ohne Behörde der Hinweis auf die untere Wasserbehörde */
function schutzWsgZeilen(f){
  const w=schutzWsg(f), z=[w.stand,w.verordnung,w.datum&&"Verordnung vom "+w.datum].filter(Boolean).map(esc);
  if(w.link) z.push(`<a href="${esc(w.link)}" target="_blank" rel="noopener">Verordnung öffnen</a>`);
  return (z.length?"<br>"+z.join(" · "):"")+"<br>"+(w.behoerde?"Behörde: "+esc(w.behoerde):"Befreiung, Genehmigung: untere Wasserbehörde (§ 52 WHG)");
}

/* Alle Angaben eines Gebiets, aufklappbar */
function schutzTabelle(f){
  const z=schutzFelder(f); if(!z.length) return "";
  return `<details class="schutzMehr"><summary>Alle Angaben</summary><table>${z.map(([n,w,link])=>`<tr><td>${esc(n)}</td><td>${link?
    `<a href="${esc(w)}" target="_blank" rel="noopener">${esc(w.replace(/^https?:\/\/(www\.)?/i,"").split("/")[0])} öffnen</a>`:esc(w)}</td></tr>`).join("")}</table></details>`;
}

/* Eine Kategorie an einer Stelle abfragen (WMS GetFeatureInfo, Toleranz nach Zoomstufe).
   Ergebnis {k, quelle, gebiete:[{f,name,kennung,zone}], fehler, ohneDienst}; auch für den Steckbrief (modi/karten/steckbrief.js) */
async function schutzAbfrage(k,ll,zoom=map.getZoom()){
  const p=map.options.crs.project(ll), res=2*Math.PI*6378137/(256*2**zoom);
  const d=k.dienst==="laender"?schutzLaenderZiel(k.art,ll):{...SD.dienste[k.dienst],url:schutzUrl(k.dienst),layers:k.layers,info:schutzInfoFormat(k.dienst)};
  if(!d) return {k,ohneDienst:true,gebiete:[]};   // Land ohne Dienst
  const quelle=d.quelle||SD.dienste[k.dienst].quelle;
  try{ const geo=d.crs==="EPSG:4326", r=await fetch(geo?schutzInfoUrl(d.url,d.layers,ll.lng,ll.lat,res/111320,d.info,d.version,d.crs)
      :schutzInfoUrl(d.url,d.layers,p.x,p.y,res,d.info,d.version));
    if(!r.ok) throw new Error(r.status);
    return {k,quelle,gebiete:schutzInfoLesen(await r.text()).map(f=>({f,...schutzName(f)}))}; }
  catch(x){ return {k,quelle,fehler:true,gebiete:[]}; }
}

/* Klick: je eingeschalteter Kategorie abfragen; Fenster nur bei Treffer. Die Gleis-Info hat Vorrang, wenn sie ein Gleis gefunden hat.
   Antwortet ein Dienst nicht, einmal je Sitzung eine Meldung (ob dort ein Gebiet liegt, bleibt dann offen) */
let schutzKlickGemeldet=false;
map.on("click",async e=>{
  if(modusAktiv!=="karten"||klickWerkzeug||!schutzAktiv().length) return;
  if(giActive()&&await GI.klick) return;
  const erg=await Promise.all(schutzAktiv().map(k=>schutzAbfrage(k,e.latlng)));
  const fehler=erg.filter(r=>r.fehler).length, treffer=erg.flatMap(r=>r.gebiete.map(g=>({k:r.k,q:r.quelle,...g})));
  if(fehler&&!schutzKlickGemeldet){ schutzKlickGemeldet=true;
    status("Angaben zu Gebieten in diesem Browser nicht abrufbar. Welche Gebiete hier liegen, zeigen die Farben und die Legende.","info",6000); }
  if(!treffer.length) return;
  const zeilen=treffer.reverse().map(t=>`<div class="schutzTreffer"><b>${esc(t.name||t.k.name)}</b>${t.zone?` · <b>${esc(t.zone)}</b>`:""}${t.k.art==="wsg"&&schutzZoneBedeutung(t.zone)?` (${schutzZoneBedeutung(t.zone)})`:""}${t.kennung?` <span class="hint">${esc(t.kennung)}</span>`:""}
    <br>${t.name?esc(t.k.name)+" · ":""}${esc(t.k.recht)}${t.k.hinweis?`<br><span class="hint">${esc(t.k.hinweis)}</span>`:""}${t.k.art==="wsg"?schutzWsgZeilen(t.f):""}${schutzTabelle(t.f)}</div>`).join("");
  const quellen=[...new Set(treffer.map(t=>t.q||SD.dienste[t.k.dienst].quelle))].map(esc).join("; ");
  const html=`<div class="gih">Gebiete hier</div>${zeilen}`+
    (fehler?`<div class="hint">Einige Kategorien konnten nicht abgefragt werden.</div>`:"")+
    `<div class="gif">Quelle: ${quellen}. Nur zur Orientierung${treffer.every(t=>t.k.gruppe==="boden")?"":", maßgeblich sind die Verordnungen"}.</div>`+
    `<button class="sec" data-steckbrief>Steckbrief für diese Stelle</button>`;
  const pop=L.popup({maxWidth:isMob()?270:340,maxHeight:Math.round(map.getSize().y*.6),className:"gipop",
    autoPanPaddingTopLeft:L.point(isMob()?56:20,isMob()?70:20),autoPanPaddingBottomRight:L.point(20,20)}).setLatLng(e.latlng).setContent(html).openOn(map);
  pop.getElement().querySelector("[data-steckbrief]").onclick=()=>{ map.closePopup(pop); steckbriefErstellen(e.latlng); };
  pop.getElement().addEventListener("toggle",()=>{ pop._updateLayout(); pop._updatePosition(); pop._adjustPan(); },true);   // aufgeklappt: Größe und Lage neu, ohne den Inhalt neu zu setzen
});
