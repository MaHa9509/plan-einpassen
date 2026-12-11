"use strict";
/* Gleis-Info per Klick (Kacheln aus bahngleise/, erzeugt von der Action) */
/* ======================= Gleis-Info per Klick =======================
   Daten: bahngleise/ (GitHub Action, OSM-Gleise mit Merkmalen) und bahnkm/ (Kilometersteine).
   Notlösung ohne Kacheln: Overpass, eine kleine Abfrage je Klick. */
map.createPane("gleisSel").style.zIndex=630; map.getPane("gleisSel").style.pointerEvents="none";
const GI={idx:undefined,cells:new Map(),sel:null,popup:null,text:""};
function giActive(){ return (($("railChk").checked&&ebeneErlaubt("bahn"))||($("kmChk").checked&&ebeneErlaubt("km")))&&!gcpMode&&!pinMode; }
function giUpdateHint(){ $("giHint").style.display=($("railChk").checked||$("kmChk").checked)?"":"none"; }
async function giIndex(){
  if(GI.idx!==undefined) return GI.idx;
  try{ const r=await fetch("bahngleise/index.json",{cache:"no-cache"}); if(!r.ok) throw 0;
    const j=await r.json(); GI.idx={stand:j.stand,g:j.groesse||.2,set:new Set(j.kacheln||[])}; }
  catch(e){ GI.idx=null; }
  return GI.idx;
}
function giDecode(t,w){ const g=w[2], pts=[]; let a=0,b=0;
  for(let i=0;i<g.length;i+=2){ a+=g[i]; b+=g[i+1]; pts.push(L.latLng(a/1e5,b/1e5)); }
  return {id:w[0],tags:t[w[1]]||{},pts}; }
function giCell(k){
  if(!GI.cells.has(k)) GI.cells.set(k,fetch("bahngleise/"+k+".json").then(r=>{ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
    .then(j=>j.w.map(w=>giDecode(j.t,w))).catch(e=>{ GI.cells.delete(k); throw e; }));
  return GI.cells.get(k);
}
function cellKeys(ll,radiusDeg,g){ const f=Math.round(1/g), ks=new Set();
  for(const dy of [-radiusDeg,0,radiusDeg]) for(const dx of [-radiusDeg,0,radiusDeg])
    ks.add(Math.floor((ll.lat+dy)*f)+"_"+Math.floor((ll.lng+dx)*f));
  return [...ks]; }
async function giWays(ll){
  const idx=await giIndex();
  if(idx){ const ks=cellKeys(ll,.002,idx.g).filter(k=>idx.set.has(k));
    const arr=await Promise.all(ks.map(giCell)); const m=new Map(); arr.flat().forEach(w=>m.set(w.id,w)); return {ways:[...m.values()],src:"Stand "+fmtDate(idx.stand)}; }
  // Notlösung: Overpass
  const q=`[out:json][timeout:20];way["railway"~"^(rail|light_rail|narrow_gauge|subway)$"](around:80,${ll.lat},${ll.lng});out tags geom;`;
  let last="";
  for(const srv of KM.servers){
    try{ const r=await fetch(srv+"?data="+encodeURIComponent(q)); if(!r.ok){ last=srv.split("/")[2]+": HTTP "+r.status; continue; }
      const j=await r.json();
      return {ways:(j.elements||[]).filter(e=>e.geometry).map(e=>({id:e.id,tags:e.tags||{},pts:e.geometry.map(p=>L.latLng(p.lat,p.lon))})),src:"live (Overpass)"};
    }catch(e){ last=srv.split("/")[2]+": "+(e.message||e); }
  }
  throw new Error("Overpass-Server ausgelastet ("+last+")");
}
async function giMilestones(ll){   // Kilometersteine im Umkreis sicherstellen (unabhängig von der Zoomstufe)
  const idx=await kmIndex();
  if(idx){ const ks=cellKeys(ll,.03,idx.g).filter(k=>idx.set.has(k)&&!KM.cells.has(k));
    ks.forEach(k=>KM.cells.set(k,fetch("bahnkm/"+k+".json").then(r=>{ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
      .then(a=>a.forEach((p,i)=>KM.seen.set(k+"/"+i,{ll:L.latLng(p[0],p[1]),v:p[2],line:p[3]||""}))).catch(e=>{ KM.cells.delete(k); })));
    await Promise.all(cellKeys(ll,.03,idx.g).filter(k=>KM.cells.has(k)).map(k=>KM.cells.get(k)));
  }
  return [...KM.seen.values()];
}
function fmtDate(d){ return d?new Date(d+"T12:00").toLocaleDateString("de-DE"):"?"; }
const fmtNum=(v,d)=>v.toLocaleString("de-DE",{minimumFractionDigits:d,maximumFractionDigits:d});
function giNearest(ways,ll){
  const P=map.latLngToContainerPoint(ll); let best=null;
  ways.forEach(w=>{ const cp=w.pts.map(p=>map.latLngToContainerPoint(p));
    for(let i=1;i<cp.length;i++){ const d=L.LineUtil.pointToSegmentDistance(P,cp[i-1],cp[i]);
      if(!best||d<best.d){ const q=L.LineUtil.closestPointOnSegment(P,cp[i-1],cp[i]); best={w,d,i,proj:map.containerPointToLatLng(q)}; } } });
  return best;
}
function giKm(ms,P,C,ref){
  // lokale Meter-Koordinaten um den Gleispunkt P
  const kx=111320*Math.cos(P.lat*Math.PI/180), ky=110540, xy=ll=>[(ll.lng-P.lng)*kx,(ll.lat-P.lat)*ky];
  let cand=ms.map(m=>{ const v=xy(m.ll); return {m,x:v[0],y:v[1],d:Math.hypot(v[0],v[1])}; }).filter(c=>c.d<2500);
  const same=cand.filter(c=>ref&&c.m.line&&c.m.line.split(";").includes(ref));
  if(same.length>=2) cand=same;
  cand.sort((a,b)=>a.d-b.d);
  if(cand.length<2||cand[0].d>1500) return null;
  const A=cand[0];
  let B=cand.find(c=>c!==A&&c.m.v!==A.m.v&&(A.x*c.x+A.y*c.y)<0), extra=false;   // Stein auf der anderen Seite
  if(!B){ B=cand.find(c=>c!==A&&c.m.v!==A.m.v); extra=true; }
  if(!B) return null;
  const bx=B.x-A.x, by=B.y-A.y, L2=bx*bx+by*by; if(!L2) return null;
  const t=(-A.x*bx-A.y*by)/L2, km=A.m.v+t*(B.m.v-A.m.v);
  const ratio=Math.abs(B.m.v-A.m.v)*1000/Math.sqrt(L2);
  const sgn=Math.sign(B.m.v-A.m.v), dx=bx*sgn, dy=by*sgn;          // Richtung steigender Kilometer
  const c=xy(C), dist=Math.hypot(c[0],c[1]), cross=dx*c[1]-dy*c[0];
  return {km,A:A.m,B:B.m,extra,unsicher:ratio<.6||ratio>1.6,dist,seite:dist<1.5?"":(cross>0?"links":"rechts")};
}
const GI_TXT={
  railway:{rail:"Eisenbahn",light_rail:"Stadtbahn",narrow_gauge:"Schmalspurbahn",subway:"U-Bahn"},
  usage:{main:"Hauptbahn",branch:"Nebenbahn",industrial:"Industrie-/Anschlussbahn",military:"Militärbahn",tourism:"Museums-/Touristikbahn",test:"Versuchsstrecke"},
  service:{siding:"Nebengleis",yard:"Rangier-/Abstellgleis",spur:"Anschlussgleis",crossover:"Gleisverbindung"},
  electrified:{contact_line:"Oberleitung",rail:"Stromschiene","4th_rail":"Stromschiene (4. Schiene)","contact_line;rail":"Oberleitung und Stromschiene",yes:"elektrifiziert",no:"nicht elektrifiziert"},
  traffic:{passenger:"Personenverkehr",freight:"Güterverkehr",mixed:"Personen- und Güterverkehr"}};
const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function giElek(t){
  let s=GI_TXT.electrified[t.electrified]||t.electrified||""; if(!s) return "";
  const v=(t.voltage||"").split(";").map(x=>+x).filter(x=>x>0).map(x=>x>=1000?fmtNum(x/1000,x%1000?1:0)+" kV":x+" V").join(" / ");
  const f=(t.frequency||"").split(";").map(x=>x==="0"?"Gleichstrom":fmtNum(+x,+x%1?1:0)+" Hz").filter(x=>!/NaN/.test(x)).join(" / ");
  return s+(v||f?" ("+[v,f].filter(Boolean).join(", ")+")":"");
}
async function giClick(ll){
  if(map.getZoom()<13){ if(!GI.zoomHinweis){ GI.zoomHinweis=true; status("Gleis-Info: zum Abfragen weiter hineinzoomen (ab Zoomstufe 13).","info",4000); } return; }
  status("Gleis-Info wird geladen …","info");
  let res; try{ res=await giWays(ll); }catch(e){ status("Gleis-Info: "+(e.message||e)+". Gleich noch einmal klicken.","err",8000); return; }
  const n=giNearest(res.ways,ll), maxPx=TOUCH?32:22;
  if(!n||n.d>maxPx){   // knapp daneben: Hinweis; weiter weg (Klick irgendwo in der Karte): still
    if(n&&n.d<=3*maxPx) status("Gleis knapp verfehlt. Direkt auf das Gleis klicken oder weiter hineinzoomen.","info",4000); else status("");
    return; }
  status("");
  const t=n.w.tags, P=n.proj, ms=await giMilestones(P).catch(()=>[]), k=giKm(ms,P,ll,t.ref);
  if(GI.sel) map.removeLayer(GI.sel);
  GI.sel=L.polyline(n.w.pts,{pane:"gleisSel",color:farbe("marke-gleis"),weight:7,opacity:.8,interactive:false}).addTo(map);
  const rows=[], add=(a,b)=>{ if(b) rows.push(`<tr><td>${a}</td><td>${b}</td></tr>`); };
  const str=[t.ref?"Strecke "+esc(t.ref):"",t.name?esc(t.name):""].filter(Boolean).join(" – ");
  let kmTxt="", kmPlain="";
  if(k){ kmPlain="km "+fmtNum(k.km,3); kmTxt=`<span class="gikm">≈ ${kmPlain}</span>`+(k.unsicher?" <span class='bad'>(unsicher, evtl. Kilometersprung)</span>":"")
      +`<br><span style="color:var(--text-hinweis);font-size:var(--schrift-klein)">${k.extra?"hochgerechnet":"interpoliert"} aus km ${fmtNum(k.A.v,1)} und ${fmtNum(k.B.v,1)}</span>`; }
  add("Bahn-km",kmTxt||"<span style='color:var(--text-hinweis)'>keine Kilometersteine in der Nähe</span>");
  const seite=k?(k.seite?`${k.seite} der Bahn (in Kilometrierungsrichtung), ${fmtNum(k.dist,0)} m von der Gleisachse`:"auf der Gleisachse"):"";
  add("Bahnseite",seite||"<span style='color:var(--text-hinweis)'>unbekannt (Kilometrierungsrichtung fehlt)</span>");
  add("Art",[GI_TXT.railway[t.railway]||t.railway,GI_TXT.usage[t.usage]||t.usage,GI_TXT.service[t.service]||t.service].filter(Boolean).map(esc).join(", "));
  add("Gleis",[t["railway:track_ref"]?"Gleis "+esc(t["railway:track_ref"]):"",t.tracks?esc(t.tracks)+"-gleisig":""].filter(Boolean).join(", "));
  add("Elektrifizierung",esc(giElek(t)));
  const vmax=[t.maxspeed?t.maxspeed+" km/h":"",t["maxspeed:forward"]?"vorwärts "+t["maxspeed:forward"]+" km/h":"",t["maxspeed:backward"]?"rückwärts "+t["maxspeed:backward"]+" km/h":""].filter(Boolean).join(", ");
  add("Höchstgeschw.",esc(vmax)+(t.highspeed==="yes"?" (Schnellfahrstrecke)":""));
  add("Verkehr",esc(GI_TXT.traffic[t["railway:traffic_mode"]]||t["railway:traffic_mode"]||""));
  const zs=[t["railway:pzb"]==="yes"?"PZB":"",t["railway:lzb"]==="yes"?"LZB":"",t["railway:etcs"]&&t["railway:etcs"]!=="no"?"ETCS "+t["railway:etcs"]:"",t["railway:radio"]?esc(t["railway:radio"]).toUpperCase():""].filter(Boolean).join(", ");
  add("Zugsicherung/Funk",zs);
  add("Spurweite",t.gauge?esc(t.gauge)+" mm"+(t.gauge==="1435"?" (Normalspur)":""):"");
  add("Bauwerk",[t.bridge&&t.bridge!=="no"?"Brücke"+(t["bridge:name"]?" „"+esc(t["bridge:name"])+"“":""):"",t.tunnel&&t.tunnel!=="no"?"Tunnel"+(t["tunnel:name"]?" „"+esc(t["tunnel:name"])+"“":""):"",t.embankment==="yes"?"Damm":"",t.cutting==="yes"?"Einschnitt":""].filter(Boolean).join(", "));
  add("Betreiber",esc(t.operator||""));
  const ep=$("epsg").value, u=proj4("EPSG:4326","EPSG:"+ep,[ll.lng,ll.lat]);
  const lage=`E ${fmtNum(u[0],1)} · N ${fmtNum(u[1],1)} (EPSG:${ep})`;
  add("Lage (Klickpunkt)",lage);
  GI.text=[str||"Gleis",kmPlain?"Bahn-km ≈ "+kmPlain.slice(3):"",k&&k.seite?k.seite+" der Bahn, "+fmtNum(k.dist,0)+" m von Gleisachse":"",lage].filter(Boolean).join("; ");
  const html=`<div class="gih">${str||"Gleis ohne Streckennummer"}</div><table>${rows.join("")}</table>
    <button class="sec" id="giCopy">Angaben kopieren</button>
    <div class="gif">Quelle: OpenStreetMap (${esc(res.src)}), <a href="https://www.openstreetmap.org/way/${n.w.id}" target="_blank" rel="noopener">Weg ${n.w.id}</a>.
    Keine amtliche DB-Angabe; Bahn-km aus Kilometersteinen berechnet.</div>`;
  GI.popup=L.popup({maxWidth:isMob()?270:340,className:"gipop",autoPanPaddingTopLeft:L.point(isMob()?56:20,isMob()?70:20),autoPanPaddingBottomRight:L.point(20,20)}).setLatLng(ll).setContent(html).openOn(map);
  const cb=document.getElementById("giCopy"); if(cb) cb.onclick=async()=>{ try{ await navigator.clipboard.writeText(GI.text); status("Angaben kopiert.","ok",3000); }catch(e){ status("Kopieren nicht möglich. Text markieren und mit Strg+C kopieren.","err",3000); } };
  return true;
}
map.on("popupclose",e=>{ if(e.popup===GI.popup&&GI.sel){ map.removeLayer(GI.sel); GI.sel=null; } });
map.on("click",e=>{ GI.klick=giActive()&&!klickWerkzeug?giClick(e.latlng):Promise.resolve(false); });   // GI.klick: true, wenn ein Gleis gezeigt wird
$("railChk").addEventListener("change",giUpdateHint); $("kmChk").addEventListener("change",giUpdateHint);
$("railBtn").addEventListener("click",giUpdateHint); giUpdateHint();
$("alkisChk").onchange=e=>{ alkisAn=e.target.checked; if(!alkisLayer) return; if(e.target.checked) alkisLayer.addTo(map); else map.removeLayer(alkisLayer); };
rebuildLayers(true);
fillLayerUi();
ladeDienststatus(); ladeGrenzen();

const landSel=$("land");
landSel.innerHTML='<option value="">automatisch (nach Kartenmitte)</option>'+Object.entries(LAENDER).sort((a,b)=>a[1].name.localeCompare(b[1].name,"de")).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join("");
function setLand(k){ if(!LAENDER[k]||k===land) return; land=k; landSel.value=k; $("epsg").value=String(LAENDER[k].epsg); rebuildLayers(); updateFn(); }
landSel.onchange=()=>{ const k=landSel.value; if(!k){ landManual=false; landAuto(); return; } landManual=true; land=""; setLand(k); };
