"use strict";
/* Steckbrief „Schutzgebiete an dieser Stelle“: Ergebnis je Kategorie, Text und Tabelle zum Kopieren und Drucken.
   Reine Funktionen, Tests: tests/steckbrief.test.js. Abfrage und Fenster: modi/karten/steckbrief.js */

const sbEsc=t=>String(t??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* Eine Kategorie: r = {gruppe, kategorie, recht, quelle, gebiete:[{name,zone,kennung}], fehler, ohneDienst, gestoert}
   Fläche (modi/karten/betroffen.js) zusätzlich: flaeche:true, lage "baufeld" | "puffer" | "", abstand (Text, nur bei Puffer)
   stufe: "betroffen" (Gebiet an der Stelle bzw. im Baufeld), "puffer" (Gebiet im Puffer), "frei" (kein Gebiet laut Dienst), "offen" (nicht geprüft) */
function steckbriefZeile(r){
  let ergebnis, stufe="offen";
  if(r.gestoert) ergebnis="nicht geprüft (Dienst gestört)";
  else if(r.ohneDienst) ergebnis="nicht geprüft (kein Dienst für dieses Land)";
  else if(r.fehler) ergebnis="nicht geprüft (Dienst antwortet nicht)";
  else if(r.lage||!r.flaeche&&r.gebiete&&r.gebiete.length){
    const namen=[...new Set((r.gebiete||[]).map(g=>[g.name||r.kategorie,g.zone,g.kennung].filter(Boolean).join(", ")))].join("; ");
    stufe=r.lage==="puffer"?"puffer":"betroffen";
    ergebnis=!r.flaeche?namen:(r.lage==="puffer"?"im Puffer, "+r.abstand:"im Baufeld")+(namen?": "+namen:"");
  } else { stufe="frei"; ergebnis=r.flaeche?"kein Gebiet in Baufeld und Puffer":"kein Gebiet an dieser Stelle"; }
  return {gruppe:r.gruppe||"",kategorie:r.kategorie,recht:r.recht||"",quelle:r.quelle||"",ergebnis,stufe};
}

/* Reihenfolge: betroffen, nicht geprüft, frei; innerhalb wie geliefert */
function steckbriefOrdnen(zeilen){
  const rang={betroffen:0,puffer:1,offen:2,frei:3};
  return zeilen.map((z,i)=>[z,i]).sort((a,b)=>rang[a[0].stufe]-rang[b[0].stufe]||a[1]-b[1]).map(x=>x[0]);
}

/* Kopf: {stelle, land, datum, hinweis (optional), bauzeiten (optional, Zeilen aus bauzeitSperrfristen)}. Hinweise: Texte zu dem, was es nicht als Karte gibt */
const SB_FUSS="Nur zur Orientierung. Maßgeblich sind die Verordnungen und die Auskünfte der zuständigen Behörden.";
function steckbriefText(kopf,zeilen,hinweise){
  const z=["Steckbrief Schutzgebiete und Restriktionen",`Stelle: ${kopf.stelle}`+(kopf.land?` (${kopf.land})`:""),`Abfrage: ${kopf.datum}`,...(kopf.hinweis?[kopf.hinweis]:[]),"",
    ["Kategorie","Ergebnis","Rechtsgrundlage","Quelle"].join("\t"),
    ...zeilen.map(r=>[r.kategorie,r.ergebnis,r.recht,r.quelle].join("\t"))];
  if(kopf.bauzeiten&&kopf.bauzeiten.length) z.push("","Bauzeiten (Sperrfristen):",...kopf.bauzeiten.map(h=>"- "+h));
  if(hinweise&&hinweise.length) z.push("","Nicht als Karte verfügbar:",...hinweise.map(h=>"- "+h));
  z.push("",SB_FUSS);
  return z.join("\n");
}
function steckbriefHtml(kopf,zeilen,hinweise){
  return `<h3>Steckbrief Schutzgebiete und Restriktionen</h3>
<p>Stelle: ${sbEsc(kopf.stelle)}${kopf.land?` (${sbEsc(kopf.land)})`:""}<br>Abfrage: ${sbEsc(kopf.datum)}${kopf.hinweis?"<br>"+sbEsc(kopf.hinweis):""}</p>
<table><thead><tr><th>Kategorie</th><th>Ergebnis</th><th>Rechtsgrundlage</th><th>Quelle</th></tr></thead><tbody>
${zeilen.map(r=>`<tr class="sb-${r.stufe}"><td>${sbEsc(r.kategorie)}</td><td>${sbEsc(r.ergebnis)}</td><td>${sbEsc(r.recht)}</td><td>${sbEsc(r.quelle)}</td></tr>`).join("\n")}
</tbody></table>${kopf.bauzeiten&&kopf.bauzeiten.length?`<p><b>Bauzeiten (Sperrfristen):</b></p><ul>${kopf.bauzeiten.map(h=>`<li>${sbEsc(h)}</li>`).join("")}</ul>`:""}${hinweise&&hinweise.length?`<p><b>Nicht als Karte verfügbar:</b></p><ul>${hinweise.map(h=>`<li>${sbEsc(h)}</li>`).join("")}</ul>`:""}
<p>${SB_FUSS}</p>`;
}

if(typeof module!=="undefined") module.exports={steckbriefZeile,steckbriefOrdnen,steckbriefText,steckbriefHtml};
