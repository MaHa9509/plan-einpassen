/* Neue Daten in Prüfung: Die Action „Kartendienste prüfen“ listet im Abschnitt „Neue Daten“ die Ebenen dieser Dienste
   und sucht im GDI-DE-Geodatenkatalog nach weiteren (scripts/neu_pruefen.py). Das Tool liest die Datei nicht;
   eingetragen wird nach dem Bericht in die passende Datei (z. B. dienste/laender.js, dienste/schutzgebiete.js).
   dienste: name, url, version, suche (Wörter: passende Ebenen zuerst); katalog: thema, worte (Suchbegriffe), laender = true: je Bundesland suchen.
   Der Inhalt zwischen den äußeren Klammern muss gültiges JSON bleiben. */
const NEUE_DATEN={
 "dienste": [
  {"name": "Wetter DWD (Warnungen, Radar; in kern/wetter.js eingebaut)", "url": "https://maps.dwd.de/geoserver/dwd/wms", "version": "1.3.0", "suche": ["warnung", "radar", "niederschlag"]},
  {"name": "Historische Karte NRW, Uraufnahme 1836–1850", "url": "https://www.wms.nrw.de/geobasis/wms_nw_uraufnahme", "version": "1.3.0"},
  {"name": "Historische Karte NRW, Neuaufnahme 1891–1912", "url": "https://www.wms.nrw.de/geobasis/wms_nw_neuaufnahme", "version": "1.3.0"},
  {"name": "Artverbreitung BfN, Fledermäuse (10-km-Raster)", "url": "https://geodienste.bfn.de/ogc/wms/INSPIRE_SD_DE_Fledermaeuse_range", "version": "1.3.0"}
 ],
 "katalog": [
  {"thema": "Historische Karten", "worte": ["Uraufnahme", "Messtischblatt", "historische Karte"], "laender": true},
  {"thema": "Umgebungslärm Straße", "worte": ["Lärmkartierung Straße", "Umgebungslärm"], "laender": true},
  {"thema": "Umgebungslärm Schiene des Bundes (EBA)", "worte": ["Eisenbahn-Bundesamt Lärmkartierung", "Umgebungslärm Schienenwege des Bundes"]},
  {"thema": "Artverbreitung FFH-Bericht (BfN)", "worte": ["INSPIRE Species Distribution BfN", "Verbreitung FFH-Arten"]}
 ]
}
