/* Neue Daten in Prüfung: Die Action „Kartendienste prüfen“ listet im Abschnitt „Neue Daten“ die Ebenen dieser Dienste
   und sucht im GDI-DE-Geodatenkatalog nach weiteren (scripts/neu_pruefen.py). Das Tool liest die Datei nicht;
   eingetragen wird nach dem Bericht in die passende Datei (z. B. dienste/laender.js, dienste/schutzgebiete.js).
   dienste: name, url, version, suche (Wörter: passende Ebenen zuerst); katalog: thema, worte (Suchbegriffe), laender = true: je Bundesland suchen.
   Der Inhalt zwischen den äußeren Klammern muss gültiges JSON bleiben. */
const NEUE_DATEN={
 "dienste": [
  {"name": "Wetter DWD (Warnungen, Radar; in kern/wetter.js eingebaut)", "url": "https://maps.dwd.de/geoserver/dwd/wms", "version": "1.3.0", "suche": ["warnung", "radar", "niederschlag"]},
  {"name": "Artverbreitung BfN, Fledermäuse (10-km-Raster)", "url": "https://geodienste.bfn.de/ogc/wms/INSPIRE_SD_DE_Fledermaeuse_range", "version": "1.3.0"},
  {"name": "DTK Hessen", "url": "https://www.gds-srv.hessen.de/cgi-bin/lika-services/ogc-free-maps.ows", "version": "1.3.0", "suche": ["dtk25", "dtk", "topographische karte", "topografische karte", "tk25"]},
  {"name": "DTK Hessen (Geoportal)", "url": "https://www.geoportal.hessen.de/mapbender/php/wms.php?inspire=1&layer_id=52113&withChilds=1", "version": "1.3.0", "suche": ["dtk25", "dtk", "topographische karte", "topografische karte", "tk25"]},
  {"name": "DTK Rheinland-Pfalz", "url": "https://geo4.service24.rlp.de/wms/rp_dtk25.fcgi", "version": "1.3.0", "suche": ["dtk25", "dtk", "topographische karte", "topografische karte", "tk25"]},
  {"name": "DTK Saarland", "url": "https://geoportal.saarland.de/freewms/dtk25", "version": "1.3.0", "suche": ["dtk25", "dtk", "topographische karte", "topografische karte", "tk25"]},
  {"name": "DTK Saarland (Geoportal)", "url": "https://geoportal.saarland.de/mapbender/php/wms.php?inspire=1&layer_id=42004&withChilds=1", "version": "1.3.0", "suche": ["dtk25", "dtk", "topographische karte", "topografische karte", "tk25"]},
  {"name": "DTK Sachsen", "url": "https://geodienste.sachsen.de/wms_geosn_dtk-pg-color/guest", "version": "1.3.0", "suche": ["dtk25", "dtk", "topographische karte", "topografische karte", "tk25"]},
  {"name": "DTK Sachsen-Anhalt", "url": "https://www.geodatenportal.sachsen-anhalt.de/wss/service/ST_LVermGeo_GDI_DTK25/guest", "version": "1.3.0", "suche": ["dtk25", "dtk", "topographische karte", "topografische karte", "tk25"]},
  {"name": "DTK Niedersachsen", "url": "https://opendata.lgln.niedersachsen.de/doorman/noauth/dtk_wms", "version": "1.3.0", "suche": ["dtk25", "dtk", "topographische karte", "topografische karte", "tk25"]},
  {"name": "DTK Hamburg (DK5)", "url": "https://geodienste.hamburg.de/HH_WMS_DK5", "version": "1.3.0", "suche": ["dtk25", "dtk", "topographische karte", "topografische karte", "tk25", "dk5", "stadtkarte"]},
  {"name": "DTK Baden-Württemberg", "url": "https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DTK_25_C", "version": "1.3.0", "suche": ["dtk25", "dtk", "topographische karte", "topografische karte", "tk25"]},
  {"name": "Historische Karte Hamburg (Staats- und Universitätsbibliothek)", "url": "https://geodienste.hamburg.de/HH_WMS_SUB_histKarten", "version": "1.3.0", "suche": ["historisch", "hist", "messtischblatt", "uraufnahme", "neuaufnahme", "preußisch"]},
  {"name": "Historische Karte Brandenburg (Forst)", "url": "https://www.brandenburg-forst.de/ogc/history", "version": "1.3.0", "suche": ["historisch", "hist", "messtischblatt", "uraufnahme", "neuaufnahme", "preußisch"]},
  {"name": "Historische Karte Saarland (Geoportal)", "url": "https://geoportal.saarland.de/mapbender/php/wms.php?inspire=1&layer_id=41888&withChilds=1", "version": "1.3.0", "suche": ["historisch", "hist", "messtischblatt", "uraufnahme", "neuaufnahme", "preußisch"]}
 ],
 "katalog": [
  {"thema": "Historische Karten", "worte": ["Uraufnahme", "Messtischblatt", "historische Karte"], "laender": true},
  {"thema": "Topografische Karte DTK25", "worte": ["DTK25", "Digitale Topographische Karte 1:25"], "laender": true},
  {"thema": "Umgebungslärm Straße", "worte": ["Lärmkartierung Straße", "Umgebungslärm"], "laender": true},
  {"thema": "Umgebungslärm Schiene des Bundes (EBA)", "worte": ["Eisenbahn-Bundesamt Lärmkartierung", "Umgebungslärm Schienenwege des Bundes"]},
  {"thema": "Artverbreitung FFH-Bericht (BfN)", "worte": ["INSPIRE Species Distribution BfN", "Verbreitung FFH-Arten"]}
 ]
}
