"use strict";
/* Was geht in welchem Bundesland: Stand je Land und Funktion aus den Dienst-Tabellen (dienste/*.js) und dem Prüfergebnis
   der Action (dienste/status.json). Reine Funktionen ohne Karte, Tests: tests/laenderstand.test.js.
   Zustand einer Zelle: ok = Landesdienst geht, ersatz = Ersatz (Esri-Luftbild bzw. bundesweite Daten), gestoert = Dienst gestört,
   keins = kein Dienst bekannt. text = Kurzbeschreibung, meldung = Fehlermeldung der Prüfung. */

/* Spalten: [Schlüssel, Kopf, voller Name]; Luftbild und Flurstücke fest, danach je Art aus dienste/schutz_laender.js */
function lsSpalten(sl){
  return [["dop","Luftbild","Amtliches Luftbild (DOP)"],["alkis","Flurst.","Flurstücke (ALKIS)"]]
    .concat(Object.entries((sl||{}).arten||{}).map(([art,a])=>[art,a.kurz||art,a.name.replace(/\s*\(Länder\)$/,"")]));
}

/* Luftbild und Flurstücke eines Landes; ohne Prüfergebnis gilt der Dienst als ok (noch nicht geprüft) */
function lsKarte(cfg,st,art){
  if(!cfg) return {s:"keins",text:"Kein freier Landesdienst bekannt."};
  const q=cfg.url.replace(/^https?:\/\//,"").split("/")[0];
  if(st&&!st.ok) return art==="dop"
    ? {s:"ersatz",text:`Landesdienst gestört (${q}), dafür Esri-Luftbild.`,meldung:st.meldung||""}
    : {s:"gestoert",text:`Landesdienst gestört (${q}).`,meldung:st.meldung||""};
  return {s:"ok",text:`Landesdienst ${q}${st?"":", noch nicht geprüft"}.`};
}

/* Dienst mit Prüfergebnis nutzbar? (wie modi/karten/schutzlaender.js: Ebene bekannt, nicht gestört, nicht nur im Bericht) */
const lsNutzbar=(c,st)=>!!(c&&!c.nur_bericht&&!(st&&!st.ok)&&((st&&st.layers)||c.layers));

/* Schutzgebiets-Art eines Landes: eigener Dienst, sonst bundesweiter Ersatz */
function lsSchutz(sl,k,art,st){
  const eigen=(sl.laender[k]||{})[art], se=((st||{})[k]||{})[art], bund=(sl.bund||{})[art], sb=((st||{})._bund||{})[art];
  const recht=(sl.arten[art]||{}).recht||"";
  if(lsNutzbar(eigen,se)) return {s:"ok",text:`Landesdienst ${eigen.url.replace(/^https?:\/\//,"").split("/")[0]}.`,recht};
  const warum=!eigen?"Kein Landesdienst bekannt":eigen.nur_bericht?"Ebene im Landesdienst noch ungeklärt"
    :se&&!se.ok?"Landesdienst gestört":"Ebene im Landesdienst noch nicht gefunden";
  const meldung=se&&!se.ok?(se.meldung||""):"";
  if(lsNutzbar(bund,sb)) return {s:"ersatz",text:`${warum}, dafür ${bund.quelle}.`,recht,meldung};
  return {s:se&&!se.ok?"gestoert":"keins",text:warum+".",recht,meldung};
}

/* Eine Zeile je Land, nach Namen sortiert: {k, name, zellen:{dop, alkis, je Art aus sl.arten}} */
function laenderStand(laender,sl,status){
  const st=status||{}, stl=st.laender||{}, sst=(st.schutz||{}).laender||{};
  return Object.keys(laender).sort((a,b)=>laender[a].name.localeCompare(laender[b].name,"de")).map(k=>{
    const c=laender[k], z={dop:lsKarte(c.dop,(stl[k]||{}).dop,"dop"),alkis:lsKarte(c.alkis,(stl[k]||{}).alkis,"alkis")};
    z.dop.recht=z.alkis.recht=c.q||"";
    for(const art in (sl||{}).arten||{}) z[art]=lsSchutz(sl,k,art,sst);
    return {k,name:c.name,zellen:z};
  });
}

/* Bundesweite Dienste (gleich in allen Ländern): je Anbieter ok, teils gestört oder gestört; Bahn-km aus OSM ohne Prüfung */
function bundStand(sd,status){
  const kat=((status||{}).schutz||{}).kategorien||{}, aus=[];
  for(const [d,c] of Object.entries(sd.dienste)){
    const ks=sd.kategorien.filter(x=>x.dienst===d); if(!c.url||!ks.length) continue;
    const weg=ks.filter(x=>kat[x.id]&&!kat[x.id].ok);
    const [anbieter,...rest]=c.quelle.split(","), kurz=(anbieter.match(/\(([^)]+)\)/)||[,anbieter])[1];
    aus.push({name:kurz+" – "+(rest.join(",").trim()||anbieter),s:!weg.length?"ok":weg.length===ks.length?"gestoert":"teils",
      text:(weg.length?"Gestört: "+weg.map(x=>x.name).join(", ")+". ":"")+"Enthält: "+ks.map(x=>x.name).join(", ")+".",
      meldung:weg.length?(kat[weg[0].id].meldung||""):""});
  }
  aus.push({name:"Bahnkilometer und Gleise (OpenStreetMap)",s:"ok",text:"Monatlich aktualisiert, Abdeckung je nach OSM-Daten."});
  return aus;
}

/* Stand als Text zum Kopieren */
function standText(zeilen,bund,geprueft,spalten){
  const w={ok:"ok",ersatz:"Ersatz",gestoert:"gestört",keins:"–",teils:"teils gestört"};
  return `Was geht in welchem Bundesland (Prüfung ${geprueft||"unbekannt"})\n`
    +bund.map(b=>`Bundesweit – ${b.name}: ${w[b.s]}`).join("\n")+"\n"
    +zeilen.map(r=>r.name+": "+spalten.map(([a,n])=>`${n} ${w[r.zellen[a].s]}`).join(", ")).join("\n");
}

if(typeof module!=="undefined") module.exports={laenderStand,bundStand,standText,lsSpalten};
