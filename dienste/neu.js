/* Neue Daten in Prüfung: Die Action „Kartendienste prüfen“ listet im Abschnitt „Neue Daten“ die Ebenen dieser Dienste
   und sucht im GDI-DE-Geodatenkatalog nach weiteren (scripts/neu_pruefen.py). Das Tool liest die Datei nicht;
   eingetragen wird nach dem Bericht in die passende Datei (z. B. dienste/laender.js, dienste/schutzgebiete.js).
   dienste: name, url, version, suche (Wörter: passende Ebenen zuerst); katalog: thema, worte (Suchbegriffe), laender = true: je Bundesland suchen.
   Der Inhalt zwischen den äußeren Klammern muss gültiges JSON bleiben. */
const NEUE_DATEN={
 "dienste": [
  {"name": "Wetter DWD (Warnungen, Radar; in kern/wetter.js eingebaut)", "url": "https://maps.dwd.de/geoserver/dwd/wms", "version": "1.3.0", "suche": ["warnung", "radar", "niederschlag"]},
  {"name": "Artverbreitung BfN, Fledermäuse (10-km-Raster)", "url": "https://geodienste.bfn.de/ogc/wms/INSPIRE_SD_DE_Fledermaeuse_range", "version": "1.3.0"},
  {"name": "Gewässernetz BfG (INSPIRE Hydrografie)", "url": "https://geoportal.bafg.de/arcgis1/services/INSPIRE/HY/MapServer/WMSServer", "version": "1.3.0", "suche": ["watercourse", "fließgewässer", "fliessgewaesser", "gewässernetz", "standingwater", "river", "lake", "gewässer"]},
  {"name": "Gewässernetz BfG (INSPIRE Hydrografie, Ersatz)", "url": "https://geoportal.bafg.de/arcgis/services/INSPIRE/HY/MapServer/WMSServer", "version": "1.3.0", "suche": ["watercourse", "fließgewässer", "fliessgewaesser", "gewässernetz", "standingwater", "river", "lake", "gewässer"]},
  {"name": "Wasserkörper BfG (INSPIRE AM, WRRL)", "url": "https://geoportal.bafg.de/arcgis1/services/INSPIRE/AM/MapServer/WMSServer", "version": "1.3.0", "suche": ["waterbodyforwfd", "wasserkörper", "river", "lake", "watercourse", "fließgewässer", "fliessgewaesser", "gewässernetz", "standingwater", "river", "lake", "gewässer"]},
  {"name": "Gewässer-km NRW (Gewässerstationierungskarte GSK3)", "url": "https://www.wms.nrw.de/umwelt/wasser/gsk3e", "version": "1.3.0", "suche": ["stationierung", "kilometer", "km", "gsk", "station", "watercourse", "fließgewässer", "fliessgewaesser", "gewässernetz", "standingwater", "river", "lake", "gewässer"]},
  {"name": "Bundeswasserstraßen-km (WSV)", "url": "https://via.bund.de/wsv/bwastr/wms", "version": "1.3.0", "suche": ["stationierung", "kilometer", "km", "gsk", "station", "bwastr", "wasserstraße"]}
 ],
 "katalog": [
  {"thema": "Historische Karten", "worte": ["Uraufnahme", "Messtischblatt", "historische Karte"], "laender": true},
  {"thema": "Topografische Karte DTK25", "worte": ["DTK25", "Digitale Topographische Karte 1:25"], "laender": true},
  {"thema": "Umgebungslärm Straße", "worte": ["Lärmkartierung Straße", "Umgebungslärm"], "laender": true},
  {"thema": "Umgebungslärm Schiene des Bundes (EBA)", "worte": ["Eisenbahn-Bundesamt Lärmkartierung", "Umgebungslärm Schienenwege des Bundes"]},
  {"thema": "Gewässerstationierung (Gewässer-km)", "worte": ["Gewässerstationierung", "Gewässerkilometer", "Stationierung Fließgewässer"], "laender": true},
  {"thema": "Gewässernetz bundesweit", "worte": ["Gewässernetz", "Bundeswasserstraßen Kilometrierung", "Fließgewässer Deutschland"]},
  {"thema": "Artverbreitung FFH-Bericht (BfN)", "worte": ["INSPIRE Species Distribution BfN", "Verbreitung FFH-Arten"]}
 ]
}
