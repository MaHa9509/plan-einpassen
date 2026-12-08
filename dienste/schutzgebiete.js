/* Schutzgebiete des BfN (bundesweit) für den Modus Karten. Der Inhalt zwischen den äußeren Klammern muss gültiges JSON bleiben,
   scripts/pruefen.py und die Action „Kartendienste prüfen“ lesen ihn.
   layers = Ebene im WMS; suche = Teil von Name oder Titel, mit dem die Action eine umbenannte Ebene wiederfindet;
   Reihenfolge = Zeichenreihenfolge (oben in der Liste = unten in der Karte); start = beim ersten Öffnen eingeschaltet. */
const SCHUTZ_DIENST={
 "url": "https://geodienste.bfn.de/ogc/wms/schutzgebiet",
 "version": "1.3.0",
 "info": "application/vnd.ogc.gml",
 "test": [53.17, 9.93],
 "quelle": "Bundesamt für Naturschutz (BfN), Schutzgebiete in Deutschland",
 "attribution": "Schutzgebiete © BfN",
 "kategorien": [
  {"id": "naturparke", "name": "Naturparke", "layers": "Naturparke", "suche": "naturpark", "recht": "§ 27 BNatSchG"},
  {"id": "lsg", "name": "Landschaftsschutzgebiete", "layers": "Landschaftsschutzgebiete", "suche": "landschaftsschutz", "recht": "§ 26 BNatSchG"},
  {"id": "br", "name": "Biosphärenreservate", "layers": "Biosphaerenreservate", "suche": "biosph", "recht": "§ 25 BNatSchG"},
  {"id": "np", "name": "Nationalparke", "layers": "Nationalparke", "suche": "nationalpark", "recht": "§ 24 Abs. 1 BNatSchG"},
  {"id": "nnm", "name": "Nationale Naturmonumente", "layers": "Nationale_Naturmonumente", "suche": "naturmonument", "recht": "§ 24 Abs. 4 BNatSchG"},
  {"id": "nsg", "name": "Naturschutzgebiete", "layers": "Naturschutzgebiete", "suche": "naturschutzgebiet", "recht": "§ 23 BNatSchG", "start": true},
  {"id": "vsg", "name": "Vogelschutzgebiete (Natura 2000)", "layers": "Vogelschutzgebiete", "suche": "vogelschutz", "recht": "§§ 31–36 BNatSchG, Vogelschutz-RL 2009/147/EG", "start": true},
  {"id": "ffh", "name": "FFH-Gebiete (Natura 2000)", "layers": "Fauna_Flora_Habitat_Gebiete", "suche": "habitat", "recht": "§§ 31–36 BNatSchG, FFH-RL 92/43/EWG", "start": true}
 ]
};
