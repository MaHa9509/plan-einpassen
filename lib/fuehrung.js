"use strict";
/* Georeferenzierung, geführter Ablauf: Ampel der Genauigkeit, Verteilung der Passpunkte, nächster Schritt.
   Reine Funktionen, Tests: tests/fuehrung.test.js. Anzeige in modi/georef/fuehrung.js */

/* Grenzen der mittleren Abweichung in Metern (Lagepläne 1:500 bis 1:2.000 auf DOP 20 cm) */
const AMPEL_GELB=1, AMPEL_ROT=3;
const zahlDe=v=>v.toLocaleString("de-DE",{maximumFractionDigits:1,minimumFractionDigits:1});

/* Ampel aus den Abweichungen je Passpunkt (Meter) und dem Verfahren.
   Ergebnis {stufe:"gruen"|"gelb"|"rot", text, rms?, schlechtester?} */
function ampel(abw,verfahren){
  const n=(abw||[]).length;
  if(n===0) return {stufe:"gelb",text:"Nur grob eingepasst, ohne Passpunkte. Für eine genaue Lage 3 Passpunkte setzen."};
  if(n===1) return {stufe:"gelb",text:"Ein Passpunkt verschiebt den Plan nur. Für eine prüfbare Lage 3 Passpunkte setzen."};
  if(n===2) return {stufe:"gelb",text:"Mit 2 Passpunkten ist die Genauigkeit nicht prüfbar. Einen 3. Punkt setzen."};
  if(verfahren==="tps"||verfahren==="mesh")
    return {stufe:"gelb",text:"Dieses Verfahren legt den Plan genau auf die Passpunkte, die Abweichung ist deshalb nicht prüfbar. Mit einem Kontrollpunkt im Luftbild prüfen."};
  const rms=Math.sqrt(abw.reduce((s,v)=>s+v*v,0)/n);
  let s=0; abw.forEach((v,i)=>{ if(v>abw[s]) s=i; });
  const kopf=`Mittlere Abweichung ${zahlDe(rms)} m`, punkt=`Punkt ${s+1} weicht am stärksten ab (${zahlDe(abw[s])} m)`;
  if(rms<AMPEL_GELB) return {stufe:"gruen",rms,schlechtester:s,text:`${kopf}: gut.`};
  if(rms<AMPEL_ROT) return {stufe:"gelb",rms,schlechtester:s,text:`${kopf}: brauchbar für Übersichten. Für genaue Grenzen die Punkte prüfen; ${punkt}.`};
  return {stufe:"rot",rms,schlechtester:s,text:`${kopf}: zu ungenau. ${punkt}, diesen Punkt löschen oder genauer setzen.`};
}

/* Liegt ein neuer Passpunkt (Bildpixel) zu nah an einem vorhandenen? Nah = weniger als 15 % der Plandiagonale.
   Ergebnis: Nummer des nahen Punkts (ab 1) oder 0 */
function passpunktNah(vorhanden,neu,w,h){
  const grenze=0.15*Math.hypot(w,h);
  let nah=0, best=Infinity;
  (vorhanden||[]).forEach((p,i)=>{ const d=Math.hypot(p[0]-neu[0],p[1]-neu[1]); if(d<grenze&&d<best){ best=d; nah=i+1; } });
  return nah;
}

/* Anleitung beim Setzen der Passpunkte: n = Zahl der gesetzten Punkte, wartet = Planpunkt gesetzt, Kartenpunkt fehlt */
function passpunktAnleitung(n,wartet){
  if(wartet) return `Punkt ${n+1}: dieselbe Stelle im Luftbild anklicken. Leertaste oder „Plan aus“ blendet den Plan aus.`;
  if(n===0) return "Punkt 1 von mindestens 3: eine markante Stelle im Plan anklicken (Gebäudeecke, Weiche, Kreuzung).";
  if(n===1) return "Punkt 2 von mindestens 3: eine Stelle weit entfernt vom ersten Punkt im Plan anklicken.";
  if(n===2) return "Punkt 3 von mindestens 3: am besten in einer dritten Ecke des Plans.";
  return "";
}

/* Nächster Schritt im geführten Ablauf. z = {plan, eingepasst, punkte, setzen}
   Ergebnis {text, knopf, aktion} oder null (während Passpunkte gesetzt werden, führt die Statuszeile) */
function naechsterSchritt(z){
  if(!z.plan) return {text:"Als Erstes den Plan laden: JPG, PNG oder PDF.",knopf:"Plan laden",aktion:"plan"};
  if(!z.eingepasst) return {text:"Plan grob auf die passende Stelle schieben. Roter Punkt = verschieben, Ecke = Größe, grüner Griff = drehen.",knopf:"Weiter",aktion:"eingepasst"};
  if(z.setzen) return null;
  if(z.punkte<3) return {text:"Für eine genaue Lage 3 Passpunkte setzen, je einen im Plan und dieselbe Stelle im Luftbild.",knopf:"Passpunkte setzen",aktion:"punkte"};
  return {text:"Lage prüfen, dann als GeoTIFF oder KMZ speichern.",knopf:"Speichern",aktion:"speichern"};
}

if(typeof module!=="undefined") module.exports={ampel,passpunktNah,passpunktAnleitung,naechsterSchritt,AMPEL_GELB,AMPEL_ROT};
