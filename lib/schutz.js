"use strict";
/* Schutzgebiete: Abfrage-Adresse (WMS GetFeatureInfo) und Lesen der Antwort. Reine Funktionen, Tests: tests/schutz.test.js */

/* GetFeatureInfo (WMS 1.3.0, EPSG:3857) für einen Punkt x/y in Metern; res = Meter je Bildpunkt der Karte */
function schutzInfoUrl(url,layer,x,y,res,format,version){
  const r=50*res, v=version||"1.3.0", p={SERVICE:"WMS",REQUEST:"GetFeatureInfo",VERSION:v,LAYERS:layer,QUERY_LAYERS:layer,STYLES:"",
    BBOX:[x-r,y-r,x+r,y+r].join(","),WIDTH:101,HEIGHT:101,INFO_FORMAT:format,FEATURE_COUNT:10};
  p[v>="1.3"?"CRS":"SRS"]="EPSG:3857"; p[v>="1.3"?"I":"X"]=50; p[v>="1.3"?"J":"Y"]=50;
  return url+(url.includes("?")?"&":"?")+Object.entries(p).map(([k,w])=>k+"="+encodeURIComponent(w)).join("&");
}

/* Antwort lesen: GeoJSON, GML/XML oder Text („name = 'wert'“). Ergebnis: Liste von Objekten {Feld: Wert}.
   Bei XML und Text beginnt ein neues Gebiet, sobald ein Feld zum zweiten Mal vorkommt. */
function schutzInfoLesen(text){
  const t=String(text||"").trim();
  if(t.startsWith("{")){ try{ return (JSON.parse(t).features||[]).map(f=>f.properties||{}); }catch(e){ return []; } }
  const felder=[];
  if(t.startsWith("<")){
    if(/ServiceException/i.test(t)) return [];
    const re=/<(?:[\w.-]+:)?([\w.-]+)(?:\s[^>]*)?>([^<]*)<\/(?:[\w.-]+:)?\1>/g; let m;
    while((m=re.exec(t))) if(m[2].trim()&&!/^(coordinates|pos|posList|lowerCorner|upperCorner|X|Y)$/i.test(m[1])) felder.push([m[1],m[2].trim()]);
  } else {
    for(const z of t.split(/\r?\n/)){ const m=/^\s*([\w.-]+)\s*=\s*'?(.*?)'?\s*$/.exec(z); if(m&&m[2]) felder.push([m[1],m[2]]); }
  }
  const out=[]; let cur=null;
  for(const [k,v] of felder){ if(!cur||k in cur){ cur={}; out.push(cur); } cur[k]=v; }
  return out;
}

/* Name und Kennung eines Gebiets aus seinen Feldern */
function schutzName(f){
  const k=Object.keys(f), such=re=>k.find(x=>re.test(x));
  const n=such(/^(name|gebietsname|gebiet_name|sitename|site_name|bezeichnung|nsg_name|lsg_name)$/i)||such(/name/i);
  const c=such(/^(sitecode|site_code|code|kennung|gebietsnummer|nummer|nr|id_nr|cdda_id)$/i);
  return {name:n?f[n]:"",kennung:c?f[c]:""};
}

if(typeof module!=="undefined") module.exports={schutzInfoUrl,schutzInfoLesen,schutzName};
