"use strict";
/* Schutzgebiete: Abfrage-Adresse (WMS GetFeatureInfo) und Lesen der Antwort. Reine Funktionen, Tests: tests/schutz.test.js */

/* GetFeatureInfo (WMS 1.3.0, EPSG:3857) für einen Punkt x/y in Metern; res = Meter je Bildpunkt der Karte.
   crs "EPSG:4326": x/y = Länge/Breite in Grad, res = Grad Länge je Bildpunkt; bei WMS 1.3.0 steht die Breite zuerst */
function schutzInfoUrl(url,layer,x,y,res,format,version,crs){
  const r=50*res, v=version||"1.3.0", geo=crs==="EPSG:4326", ry=geo?r*Math.cos(y*Math.PI/180):r,
    b=geo&&v>="1.3"?[y-ry,x-r,y+ry,x+r]:[x-r,y-ry,x+r,y+ry],
    p={SERVICE:"WMS",REQUEST:"GetFeatureInfo",VERSION:v,LAYERS:layer,QUERY_LAYERS:layer,STYLES:"",
    BBOX:b.join(","),WIDTH:101,HEIGHT:101,INFO_FORMAT:format,FEATURE_COUNT:10};
  p[v>="1.3"?"CRS":"SRS"]=crs||"EPSG:3857"; p[v>="1.3"?"I":"X"]=50; p[v>="1.3"?"J":"Y"]=50;
  return url+(url.includes("?")?"&":"?")+Object.entries(p).map(([k,w])=>k+"="+encodeURIComponent(w)).join("&");
}

/* Antwort lesen: GeoJSON, GML/XML oder Text (leeres GML mit gml:null und HTML-Seiten ergeben keine Gebiete) („name = 'wert'“). Ergebnis: Liste von Objekten {Feld: Wert}.
   ArcGIS-XML: Felder als Merkmale (<FIELDS NAME="…"/>, je Element ein Gebiet) oder als Paare <Field><FieldName>…</FieldName><FieldValue>…</FieldValue></Field>.
   Bei XML und Text beginnt ein neues Gebiet, sobald ein Feld zum zweiten Mal vorkommt. */
const xmlText=w=>w.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(m,e)=>e[0]==="#"?String.fromCodePoint(e[1].toLowerCase()==="x"?parseInt(e.slice(2),16):+e.slice(1)):{amp:"&",lt:"<",gt:">",quot:'"',apos:"'"}[e.toLowerCase()]).trim();
function schutzInfoLesen(text){
  const t=String(text||"").trim();
  if(t.startsWith("{")){ try{ return (JSON.parse(t).features||[]).map(f=>f.properties||{}); }catch(e){ return []; } }
  const felder=[];
  if(t.startsWith("<")){
    if(/ServiceException/i.test(t)||/^<(!doctype\s+)?html/i.test(t)) return [];   // HTML-Seite statt Daten: kein Gebiet lesbar
    let m; const merk=/<(?:[\w.-]+:)?FIELDS\s([^>]*?)\/?>/gi, attr=/([^\s=<>"'/]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;   // Merkmalsnamen auch mit Umlauten („Zuständige_Behörde“)
    if(merk.test(t)){   // ArcGIS „text/xml“: ein Element je Gebiet, Felder als Merkmale
      const out=[]; merk.lastIndex=0;
      while((m=merk.exec(t))){ const g={}; let a; while((a=attr.exec(m[1]))){ const w=xmlText(a[2]??a[3]); if(w&&!/^xmlns/i.test(a[1])) g[a[1]]=w; } if(Object.keys(g).length) out.push(g); }
      return out;
    }
    const paar=/<(?:[\w.-]+:)?FieldName>([^<]*)<\/(?:[\w.-]+:)?FieldName>\s*<(?:[\w.-]+:)?FieldValue>([^<]*)<\/(?:[\w.-]+:)?FieldValue>/g;
    while((m=paar.exec(t))) if(xmlText(m[2])) felder.push([xmlText(m[1]),xmlText(m[2])]);
    const re=/<(?:[\w.-]+:)?([\w.-]+)(?:\s[^>]*)?>([^<]*)<\/(?:[\w.-]+:)?\1>/g, elemente=x=>{ const f=[]; re.lastIndex=0;
      while((m=re.exec(x))) if(m[2].trim()&&!/^(coordinates|pos|posList|lowerCorner|upperCorner|X|Y|null)$/i.test(m[1])) f.push([m[1],xmlText(m[2])]);
      return f; };
    const teile=felder.length?[]:t.split(/<(?:[\w.-]+:)?(?:featureMember|member)[\s>]/).slice(1);
    if(teile.length) return teile.map(x=>{ const g={};   // GML mit featureMember: je Element ein Gebiet, doppelte Felder (INSPIRE) zusammengefasst
      for(const [k,v] of elemente(x)) g[k]=!(k in g)?v:g[k].split("; ").includes(v)?g[k]:g[k]+"; "+v; return g; }).filter(g=>Object.keys(g).length);
    if(!felder.length) felder.push(...elemente(t));
  } else {
    for(const z of t.split(/\r?\n/)){ const m=/^\s*([\w.-]+)\s*=\s*'?(.*?)'?\s*$/.exec(z); if(m&&m[2]) felder.push([m[1],m[2]]); }
  }
  const out=[]; let cur=null;
  for(const [k,v] of felder){ if(!cur||k in cur){ cur={}; out.push(cur); } cur[k]=v; }
  return out;
}

/* Name, Kennung und (bei Wasserschutzgebieten) Schutzzone eines Gebiets aus seinen Feldern; BÜK 200: Legendentext als Name, Legende als Kennung */
function schutzName(f){
  const k=Object.keys(f), such=re=>k.find(x=>re.test(x)), ohneZone=k.filter(x=>!/zone/i.test(x));
  const n=such(/^(name|gebietsname|gebiet_name|sitename|site_name|bezeichnung|nsg_name|lsg_name|wsg_name|wsg|legendentext|text)$/i)||ohneZone.find(x=>/name/i.test(x));
  const c=such(/^(sitecode|site_code|code|kennung|gebietsnummer|nummer|nr|id_nr|cdda_id|wsg_nr|legende|localid)$/i);
  const z=such(/^(zone|schutzzone|szone|wsg_zone|zone_bez|zonenbez\w*|zonen?_?name|zonenart)$/i)||such(/zone/i);
  return {name:n?f[n]:"",kennung:c?f[c]:"",zone:z?schutzZone(f[z]):""};
}
/* Schutzzone einheitlich: „2“, „II“, „Zone II“, „Schutzzone IIIA“ → „Zone II“ bzw. „Zone IIIA“ */
function schutzZone(v){
  const t=String(v??"").trim(); if(!t) return "";
  const m=/^(?:(?:schutz|wasserschutz)?zone\s*)?([1-3]|i{1,3})\s*([ab])?$/i.exec(t);
  if(!m) return /^\w{1,4}$/.test(t)?"Zone "+t:t;   // kurze Kürzel („Z2“) mit „Zone“, Freitext („Fassungsbereich“) wie geliefert
  return "Zone "+(["","I","II","III"][+m[1]]||m[1].toUpperCase())+(m[2]?m[2].toUpperCase():"");
}

/* INSPIRE Protected Sites (z. B. SH): Feldnamen und Schutzarten lesbar */
const INSPIRE_FELD={text:"Bezeichnung",localid:"Kennung",characterstring:"Rechtsgrundlage",legalfoundationdate:"Festsetzung",datetime:"Datum",siteprotectionclassification:"Schutzart"};
const INSPIRE_SCHUTZ={natureConservation:"Naturschutz",archaeological:"archäologisches Denkmal",cultural:"Kulturdenkmal",ecological:"ökologisch",landscape:"Landschaft",environment:"Umwelt",geological:"geologisch"};
/* Alle Angaben eines Gebiets für die Tabelle: technische Felder weg, Feldnamen lesbar, Datum deutsch, Adressen als Link.
   Ergebnis: Liste von [Feldname, Wert, ist_link] */
function schutzFelder(f){
  const technisch=/^(objectid|fid|ogc_fid|gid|oid|globalid|shape|shape[._ ].*|st_area.*|st_length.*|geom|geometry|the_geom|boundedby|msgeometry|namespace|language)$/i;
  const leer=/^(null|<null>|none|-|nan)?$/i;
  return Object.entries(f).filter(([k,v])=>!technisch.test(k)&&!leer.test(String(v??"").trim())).map(([k,v])=>{
    let n=INSPIRE_FELD[k.toLowerCase()]||k.replace(/[_.]+/g," ").trim(); if(n===n.toUpperCase()) n=n.charAt(0)+n.slice(1).toLowerCase();
    if(/^siteprotectionclassification$/i.test(k)) v=String(v).split("; ").map(x=>INSPIRE_SCHUTZ[x]||x).join("; ");
    n=n.replace(/(fl|beh|gr|gew|schl|g|zust|ma)(ae|oe|ue)(che|rde|sse|sser|ssel|ltig|ndig|ssnahme)/gi,(m,x,u,y)=>x+{ae:"ä",oe:"ö",ue:"ü"}[u.toLowerCase()]+y);
    let w=String(v).trim(); const d=/^(\d{4})-(\d{2})-(\d{2})(?:[T ]00:00(?::00)?(?:\.0+)?Z?)?$/.exec(w);
    if(d) w=`${d[3]}.${d[2]}.${d[1]}`;
    return [n,w,/^https?:\/\/\S+$/i.test(w)];
  });
}

/* Wasserschutzgebiet genauer: Bedeutung der Zone (DVGW W 101/W 102), Stand, Verordnung mit Datum und Link, Behörde.
   Felder je Land verschieden, deshalb über Muster im Feldnamen; Ergebnis nur mit den gefundenen Angaben */
function schutzZoneBedeutung(zone){
  const z=String(zone||"");
  if(/^Zone I$/.test(z)) return "Fassungsbereich";
  if(/^Zone II$/.test(z)) return "engere Schutzzone";
  if(/^Zone III[AB]?$/.test(z)||/^Zone III\b/.test(z)) return "weitere Schutzzone";   // auch „Zone III und IIIA“ (BW)
  return "";
}
function schutzWsg(f){
  const e=schutzFelder(f), istDatum=w=>/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(w);
  const such=(re,ohne)=>e.find(([n,w,l])=>re.test(n)&&!l&&!(ohne&&ohne.test(n)));
  const vo=such(/verordnung|^r?vo$|^r?vo |rechtsgrundl|rechtsvorschrift/i,/datum|date|link|url/i);
  const datum=such(/(verordnung|^r?vo|inkraft|in kraft|festsetz|rechtskr|erlass).*(datum|date)|(datum|date).*(verordnung|vo$)|inkraft|in kraft|festsetz|rechtskr/i)
    ||(vo&&istDatum(vo[1])?vo:null)||such(/datum|date|verkünd|bekannt/i,/aktual|erstell|erfass|änder|pflege/i);
  let stand=such(/status|zustand|verfahren|rechtsstand|^stand$|^art$/i)||e.find(([n,w])=>/^(festgesetzt|geplant|vorläufig\b.*|im verfahren|in aufstellung)$/i.test(w));
  const beh=such(/beh(ö|oe)rde|zust(ä|ae)nd|wasserbeh|uwb|landratsamt|^dst$|dienststelle/i);
  const link=e.filter(([n,w,l])=>l).sort((a,b)=>(/vo|verordnung|dok|pdf|rechts/i.test(b[0]))-(/vo|verordnung|dok|pdf|rechts/i.test(a[0])))[0];
  const o={};
  if(stand) o.stand={F:"festgesetzt",P:"geplant"}[stand[1]]||stand[1];   // NW: Status F bzw. P
  if(vo&&vo!==datum) o.verordnung=vo[1];
  if(datum) o.datum=datum[1];
  if(link) o.link=link[1];
  if(beh) o.behoerde=beh[1];
  return o;
}

if(typeof module!=="undefined") module.exports={schutzInfoUrl,schutzInfoLesen,schutzName,schutzZone,schutzFelder,schutzZoneBedeutung,schutzWsg};
