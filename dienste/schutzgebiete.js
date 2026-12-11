/* Schutzgebiete und Restriktionen (bundesweite Dienste) für den Modus Karten. Der Inhalt zwischen den äußeren Klammern muss
   gültiges JSON bleiben, scripts/pruefen.py und die Action „Kartendienste prüfen“ lesen ihn.
   gruppen: aufklappbare Abschnitte im Seitenfeld (hinweis = fester Text, auch ohne Karte).
   dienste: WMS je Anbieter; alternativen = Ausweich-Adressen, die Action nimmt die erste, die antwortet; kandidaten = weitere Dienste, deren Ebenen die Action nur im Bericht auflistet; katalog = Suchwort für weitere Dienste des Anbieters im GDI-DE-Katalog (nur Bericht); z = Lage übereinander (größer = weiter oben), test = Prüfpunkt der Action [Breite, Länge].
   kategorien: layers = Ebene im WMS (BÜK 200: die 55 Kartenblätter 0–54, je Blatt eine Ebene); suche = Wörter in Name oder Titel, mit denen die Action eine umbenannte Ebene wiederfindet;
   Reihenfolge = Zeichenreihenfolge innerhalb eines Dienstes (oben in der Liste = unten in der Karte); start = beim ersten Öffnen an; hinweis = Zusatz im Klick-Fenster. */
const SCHUTZ_DIENST={
 "gruppen": [
  {"id": "natur", "name": "Natur", "offen": true},
  {"id": "wasser", "name": "Wasser",
   "hinweis": "Die Hochwasser-Gefahrenkarten (§ 74 WHG) zeigen Überflutungsflächen, keine festgesetzten Überschwemmungsgebiete (§ 76 WHG, Verordnung der Länder). Die Länderkategorien zeigen die Daten der Länder, wo es keinen Landesdienst gibt, die Meldungen der Länder an die BfG. Gewässerrandstreifen: § 38 WHG, Breite nach Landesrecht (z. B. § 29 WG BW, Art. 16 BayNatSchG). Wasserschutzzonen: Zone I Fassungsbereich, Zone II engere, Zone III (IIIA/IIIB) weitere Schutzzone (Abgrenzung nach DVGW W 101/W 102). Verbote und Genehmigungspflichten stehen in der jeweiligen Schutzgebietsverordnung (§§ 51, 52 WHG); Befreiung oder Genehmigung bei der unteren Wasserbehörde."},
  {"id": "boden", "name": "Boden",
   "hinweis": "Altlasten und Verdachtsflächen (§ 11 BBodSchG, Landeskataster) sind nicht öffentlich: Auskunft bei der unteren Bodenschutzbehörde. Kampfmittelverdacht beim Kampfmittelbeseitigungsdienst des Landes erfragen."},
  {"id": "denkmal", "name": "Denkmal",
   "hinweis": "Bau- und Bodendenkmale führen die Länder, Bodendenkmale oft nicht öffentlich. Auskunft beim Landesamt für Denkmalpflege. Funde bei Erdarbeiten sind nach Landesrecht sofort zu melden (z. B. Art. 8 BayDSchG, § 20 DSchG BW, § 14 NDSchG)."}
 ],
 "dienste": {
  "bfn": {"url": "https://geodienste.bfn.de/ogc/wms/schutzgebiet", "version": "1.3.0", "info": "application/vnd.ogc.gml", "z": 3, "opacity": 0.75,
   "test": [53.17, 9.93], "quelle": "Bundesamt für Naturschutz (BfN), Schutzgebiete in Deutschland", "attribution": "Schutzgebiete © BfN"},
  "bfg": {"url": "https://geoportal.bafg.de/arcgis1/services/INSPIRE/NZ/MapServer/WMSServer",
   "alternativen": ["https://geoportal.bafg.de/arcgis/services/INSPIRE/NZ/MapServer/WMSServer"],
   "katalog": "Hochwassergefahrenkarte",
   "version": "1.3.0", "info": "text/xml", "z": 2, "opacity": 0.6,
   "test": [50.94, 6.97], "quelle": "Bundesanstalt für Gewässerkunde (BfG), Hochwassergefahrenkarten nach HWRM-RL (Daten der Länder)", "attribution": "Hochwasser © BfG / Länder"},
  "bgr": {"url": "https://services.bgr.de/wms/boden/buek200/", "version": "1.3.0", "info": "text/xml", "z": 1, "opacity": 0.5,
   "test": [51.16, 10.45], "quelle": "Bundesanstalt für Geowissenschaften und Rohstoffe (BGR), Bodenübersichtskarte 1:200 000", "attribution": "BÜK 200 © BGR"}
 },
 "kategorien": [
  {"id": "naturparke", "gruppe": "natur", "dienst": "bfn", "name": "Naturparke", "layers": "Naturparke", "suche": ["naturpark"], "recht": "§ 27 BNatSchG"},
  {"id": "lsg", "gruppe": "natur", "dienst": "bfn", "name": "Landschaftsschutzgebiete", "layers": "Landschaftsschutzgebiete", "suche": ["landschaftsschutz"], "recht": "§ 26 BNatSchG"},
  {"id": "br", "gruppe": "natur", "dienst": "bfn", "name": "Biosphärenreservate", "layers": "Biosphaerenreservate", "suche": ["biosph"], "recht": "§ 25 BNatSchG"},
  {"id": "np", "gruppe": "natur", "dienst": "bfn", "name": "Nationalparke", "layers": "Nationalparke", "suche": ["nationalpark"], "recht": "§ 24 Abs. 1 BNatSchG"},
  {"id": "nnm", "gruppe": "natur", "dienst": "bfn", "name": "Nationale Naturmonumente", "layers": "Nationale_Naturmonumente", "suche": ["naturmonument"], "recht": "§ 24 Abs. 4 BNatSchG"},
  {"id": "nsg", "gruppe": "natur", "dienst": "bfn", "name": "Naturschutzgebiete", "layers": "Naturschutzgebiete", "suche": ["naturschutzgebiet"], "recht": "§ 23 BNatSchG", "start": true},
  {"id": "vsg", "gruppe": "natur", "dienst": "bfn", "name": "Vogelschutzgebiete (Natura 2000)", "layers": "Vogelschutzgebiete", "suche": ["vogelschutz"], "recht": "§§ 31–36 BNatSchG, Vogelschutz-RL 2009/147/EG", "start": true},
  {"id": "ffh", "gruppe": "natur", "dienst": "bfn", "name": "FFH-Gebiete (Natura 2000)", "layers": "Fauna_Flora_Habitat_Gebiete", "suche": ["habitat"], "recht": "§§ 31–36 BNatSchG, FFH-RL 92/43/EWG", "start": true},
  {"id": "hq", "gruppe": "wasser", "dienst": "bfg", "name": "Hochwasser-Gefahrenflächen (alle Szenarien)", "layers": "NZ.HazardArea", "suche": ["hazardarea", "gefahrenfläche", "überflutung"], "recht": "§ 74 Abs. 2 WHG (HQ häufig, HQ100, HQ extrem)"},
  {"id": "buek200", "gruppe": "boden", "dienst": "bgr", "name": "Bodenübersichtskarte BÜK 200", "layers": "0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54", "suche": ["buek200", "bük200", "bodenübersicht", "boden"], "recht": "Bodenfunktionen § 2 Abs. 2 BBodSchG", "hinweis": "Maßstab 1:200 000, nicht flurstücksgenau; für die Bodenfunktionsbewertung die Bodenkarten des Landes heranziehen."}
 ]
};
