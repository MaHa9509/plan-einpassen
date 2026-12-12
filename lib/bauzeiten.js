"use strict";
/* Bauzeiten-Check: gesetzliche Sperrfristen und übliche Bauzeitenregelungen je Maßnahme, Bund und Länder.
   Reine Funktionen, Tests: tests/bauzeiten.test.js. Fristen: von/bis als „MM-TT“ (Sperrzeit, beide Tage einschließlich),
   ganzjaehrig = gilt immer (Schutz eines Objekts, Genehmigung nötig). stufe rot = Verbot, gelb = falls zutreffend bzw. fachliche Regel. */
const BZ_MASSNAHMEN=[
  {id:"gehoelz",name:"Gehölze fällen, roden, auf den Stock setzen"},
  {id:"roehricht",name:"Röhricht zurückschneiden"},
  {id:"baufeld",name:"Baufeldfreimachung (Vegetation, Oberboden)"},
  {id:"gebaeude",name:"Abriss oder Sanierung von Gebäuden"},
  {id:"quartier",name:"Höhlen, Stollen, Keller, Bunker betreten"},
  {id:"graben",name:"Graben mit Grabenfräse räumen"}
];
const BZ_REGELN=[
  {m:"gehoelz",von:"03-01",bis:"09-30",stufe:"rot",norm:"§ 39 Abs. 5 S. 1 Nr. 2 BNatSchG",
   text:"Bäume außerhalb des Waldes, von Kurzumtriebsplantagen und gärtnerisch genutzten Grundflächen, Hecken, lebende Zäune, Gebüsche und andere Gehölze nicht abschneiden, auf den Stock setzen oder beseitigen.",
   ausnahmen:"Schonende Form- und Pflegeschnitte; behördlich angeordnete oder zugelassene Maßnahmen, die nicht zu anderer Zeit möglich sind; Verkehrssicherheit; zulässige Bauvorhaben, wenn nur geringfügiger Gehölzbewuchs beseitigt wird (§ 39 Abs. 5 S. 2 BNatSchG). Sonst Befreiung (§ 67 BNatSchG)."},
  {m:"roehricht",von:"03-01",bis:"09-30",stufe:"rot",norm:"§ 39 Abs. 5 S. 1 Nr. 3 BNatSchG",
   text:"Röhrichte nicht zurückschneiden; außerhalb dieser Zeit nur in Abschnitten.",ausnahmen:"Wie bei Gehölzen (§ 39 Abs. 5 S. 2 BNatSchG), sonst Befreiung (§ 67 BNatSchG)."},
  {m:"graben",ganzjaehrig:true,stufe:"gelb",norm:"§ 39 Abs. 5 S. 1 Nr. 4 BNatSchG",
   text:"Falls der Naturhaushalt, vor allem die Tierwelt, dadurch erheblich beeinträchtigt wird: ständig wasserführende Gräben nicht mit Grabenfräsen räumen.",ausnahmen:"Andere Räumgeräte oder Räumung ohne erhebliche Beeinträchtigung."},
  {m:"quartier",von:"10-01",bis:"03-31",stufe:"rot",norm:"§ 39 Abs. 6 BNatSchG",
   text:"Höhlen, Stollen, Erdkeller und ähnliche Räume, die als Winterquartier von Fledermäusen dienen, nicht aufsuchen.",ausnahmen:"Unaufschiebbare und nur geringfügig störende Handlungen; touristisch erschlossene oder stark genutzte Bereiche."},
  {m:"baufeld",von:"03-01",bis:"09-30",stufe:"gelb",norm:"§ 44 Abs. 1 Nr. 1–3 BNatSchG",
   text:"Übliche Bauzeitenregelung: Baufeld außerhalb der Brutzeit freimachen, sonst vorher auf Bruten und Lebensstätten kontrollieren. Die Zugriffsverbote gelten ganzjährig."},
  {m:"gebaeude",ganzjaehrig:true,stufe:"gelb",norm:"§ 44 Abs. 1 BNatSchG",
   text:"Vorher auf Gebäudebrüter und Fledermäuse kontrollieren; die Zugriffsverbote gelten ganzjährig."},
  {m:"gehoelz",land:"BY",ganzjaehrig:true,stufe:"gelb",norm:"Art. 16 Abs. 1 S. 1 Nr. 1 BayNatSchG",
   text:"Falls Hecke, lebender Zaun, Feldgehölz oder -gebüsch (auch Ufergehölz) in der freien Natur: ganzjährig nicht roden, abschneiden, fällen oder erheblich beeinträchtigen; bestandserhaltende Pflege bleibt möglich.",
   ausnahmen:"Verkehrssicherheit öffentlicher Verkehrswege, Gewässerunterhaltung; sonst Ausnahme der unteren Naturschutzbehörde."},
  {m:"gehoelz",land:"BB",ganzjaehrig:true,stufe:"gelb",norm:"§ 17 BbgNatSchAG",
   text:"Falls Allee: ganzjährig gesetzlich geschützt, nicht beseitigen, zerstören oder beschädigen.",ausnahmen:"Ausnahme oder Befreiung (§ 67 BNatSchG) der unteren Naturschutzbehörde."},
  {m:"gehoelz",land:"MV",ganzjaehrig:true,stufe:"gelb",norm:"§ 19 NatSchAG M-V",
   text:"Falls Allee oder einseitige Baumreihe an Verkehrsflächen und Feldwegen: ganzjährig gesetzlich geschützt.",ausnahmen:"Ausnahme (§ 19 Abs. 2 NatSchAG M-V) oder Befreiung (§ 67 BNatSchG)."},
  {m:"gehoelz",land:"SH",von:"03-01",bis:"11-14",stufe:"gelb",norm:"§ 21 LNatSchG SH mit Durchführungsbestimmungen zum Knickschutz",
   text:"Falls Knick: auf den Stock setzen nur vom 01.10. bis Ende Februar, seitlich einkürzen nur vom 15.11. bis Ende Februar."}
];

/* Überschneidung des Zeitraums von–bis (ISO „JJJJ-MM-TT“) mit der jährlichen Sperrzeit; Ergebnis Liste {von,bis} */
function bzTage(von,bis,r){
  if(r.ganzjaehrig) return [{von,bis}];
  const out=[], j0=+von.slice(0,4)-1, j1=+bis.slice(0,4);
  for(let j=j0;j<=j1;j++){
    const a=`${j}-${r.von}`, b=`${r.bis<r.von?j+1:j}-${r.bis}`;   // Sperrzeit über den Jahreswechsel (01.10.–31.03.)
    const s=a>von?a:von, e=b<bis?b:bis;
    if(s<=e) out.push({von:s,bis:e});
  }
  return out;
}

/* Regeln für Maßnahme, Zeitraum und Land, die greifen: [{stufe,norm,text,ausnahmen,tage}], rote zuerst */
function bauzeitPruefen(m,von,bis,land){
  if(!von||!bis||bis<von) return [];
  return BZ_REGELN.filter(r=>r.m===m&&(!r.land||r.land===land)).map(r=>({...r,tage:bzTage(von,bis,r)}))
    .filter(r=>r.tage.length).sort((a,b)=>(a.stufe==="rot"?0:1)-(b.stufe==="rot"?0:1));
}

const bzDatum=d=>d.split("-").reverse().join(".");
/* Eine Zeile für das Protokoll (Onsite-Vorlage) */
function bauzeitText(name,von,bis,treffer){
  const z=treffer.map(t=>`${t.stufe==="rot"?"Verbot":"Hinweis"} ${t.ganzjaehrig?"ganzjährig":t.tage.map(x=>bzDatum(x.von)+"–"+bzDatum(x.bis)).join(", ")} (${t.norm})`);
  return `${name}, ${bzDatum(von)}–${bzDatum(bis)}: ${z.length?z.join("; "):"keine Sperrfrist"}.`;
}

/* Sperrfristen des Bundes und des Landes (Kürzel) als Zeilen für den Steckbrief, Verbote zuerst */
function bauzeitSperrfristen(land){
  const tt=d=>d.split("-").reverse().join(".")+".", name=m=>(BZ_MASSNAHMEN.find(x=>x.id===m)||{}).name||m;
  return BZ_REGELN.filter(r=>!r.land||r.land===land).sort((a,b)=>(a.stufe==="rot"?0:1)-(b.stufe==="rot"?0:1))
    .map(r=>`${name(r.m)}: ${r.ganzjaehrig?"ganzjährig":tt(r.von)+"–"+tt(r.bis)}, ${r.stufe==="rot"?"Verbot":"falls zutreffend"} (${r.norm})`);
}

if(typeof module!=="undefined") module.exports={BZ_MASSNAHMEN,BZ_REGELN,bzTage,bauzeitPruefen,bauzeitText,bauzeitSperrfristen};
