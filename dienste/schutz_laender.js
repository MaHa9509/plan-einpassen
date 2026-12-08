/* Schutzgebiete der Länder (Modus Karten): Wasserschutz-, Überschwemmungsgebiete und gesetzlich geschützte Biotope.
   Der Inhalt zwischen den äußeren Klammern muss gültiges JSON bleiben, scripts/pruefen.py und die Action „Kartendienste prüfen“ lesen ihn.
   arten: Kategorie im Seitenfeld; suche = Wörter in Name oder Titel, mit denen die Action die Ebene im Dienst findet;
          katalog = Suchbegriff für den GDI-DE-Geodatenkatalog, wenn ein Land noch keinen Dienst hat;
          zonen = die Action wählt die Ebenen der Schutzzonen (Sammelebene oder alle Zonen-Ebenen).
   bund: bundesweiter Ersatz der BfG für Länder ohne eigenen oder mit gestörtem Dienst (an der Landesgrenze zugeschnitten).
   laender: je Land und Art ein WMS (layers leer = die Action sucht die Ebene), null = noch kein Dienst bekannt;
            titel = Titel der Ebenen; die Action nimmt die Ebenen mit diesen Titeln, auch wenn der Anbieter die Namen ändert;
            nur_bericht = die Action prüft und listet die Ebenen, das Tool zeigt den Dienst noch nicht (Ebene ungeklärt).
   Das Tool zeigt ein Land erst, wenn die Ebene bekannt ist (hier eingetragen oder von der Action gefunden). */
const SCHUTZ_LAENDER={
 "arten": {
  "wsg": {"name": "Wasserschutzgebiete (Länder)", "gruppe": "wasser", "recht": "§§ 51–53 WHG, Verordnungen der Länder", "suche": ["wasserschutzgebiet", "trinkwasserschutz", "wasserschutz", "wsg"], "katalog": "Wasserschutzgebiete", "zonen": true},
  "uesg": {"name": "Überschwemmungsgebiete festgesetzt und vorläufig gesichert (Länder)", "gruppe": "wasser", "recht": "§ 76 Abs. 2 und 3, § 78 WHG", "suche": ["überschwemmungsgebiet", "ueberschwemmungsgebiet", "uesg", "üsg"], "katalog": "Überschwemmungsgebiete"},
  "biotope": {"name": "Geschützte Biotope (Länder)", "gruppe": "natur", "recht": "§ 30 BNatSchG i. V. m. Landesrecht", "suche": ["gesetzlich geschützte biotope", "geschützte biotope", "geschuetzte biotope", "biotop"], "katalog": "gesetzlich geschützte Biotope"}
 },
 "bund": {
  "wsg": {"url": "https://geoportal.bafg.de/arcgis3/services/WFD/WSG/MapServer/WMSServer", "layers": "1,0", "version": "1.3.0", "quelle": "BfG, Wasserschutzgebiete (WRRL-Berichterstattung der Länder)"},
  "uesg": {"url": "https://geoportal.bafg.de/arcgis1/services/INSPIRE/AM/MapServer/WMSServer", "layers": "", "version": "1.3.0", "suche": ["überschwemmungsgebiet", "ueberschwemmungsgebiet", "floodplain"], "quelle": "BfG, INSPIRE Area Management (Meldungen der Länder)"}
 },
 "laender": {
  "BW": {"wsg": {"url": "https://rips-gdi.lubw.baden-wuerttemberg.de/arcgis/services/wms/UIS_0100007500200036_AGGR/MapServer/WMSServer", "layers": "", "version": "1.3.0"}, "uesg": null, "biotope": null},
  "BY": {"wsg": {"url": "https://www.lfu.bayern.de/gdi/wms/wasser/wsg", "layers": "", "version": "1.3.0"}, "uesg": {"url": "https://www.lfu.bayern.de/gdi/wms/wasser/ueberschwemmungsgebiete", "layers": "festsetzung,sicherung", "version": "1.3.0"}, "biotope": {"url": "https://www.lfu.bayern.de/gdi/wms/natur/biotopkartierung", "layers": "", "version": "1.3.0"}},
  "BE": {"wsg": null, "uesg": {"url": "https://gdi.berlin.de/services/wms/ua_uesg", "layers": "c_ueberschwemmungsgebiete", "version": "1.3.0"}, "biotope": null},
  "BB": {"wsg": {"url": "https://maps.brandenburg.de/services/wms/wsg", "layers": "", "version": "1.3.0"}, "uesg": {"url": "https://maps.brandenburg.de/services/wms/uesg", "layers": "", "version": "1.3.0"}, "biotope": null},
  "HB": {"wsg": {"url": "https://geodienste.bremen.de/wms_wasserschutzgebiete", "layers": "", "version": "1.3.0"}, "uesg": {"url": "https://geodienste.bremen.de/wms_ueberschwemmungsgebiete", "layers": "", "version": "1.3.0"}, "biotope": {"url": "https://geodienste.bremen.de/wms_geschuetzte_biotope", "layers": "", "version": "1.3.0"}},
  "HH": {"wsg": null, "uesg": {"url": "https://geodienste.hamburg.de/HH_WMS_UESG", "layers": "", "version": "1.3.0"}, "biotope": {"url": "https://geodienste.hamburg.de/HH_WMS_Biotopkataster", "layers": "", "version": "1.3.0"}},
  "HE": {"wsg": {"url": "https://www.geoportal.hessen.de/mapbender/php/wms.php?inspire=1&layer_id=60729&withChilds=1", "layers": "", "version": "1.3.0", "nur_bericht": true}, "uesg": {"url": "https://www.geoportal.hessen.de/mapbender/php/wms.php?inspire=1&layer_id=61274&withChilds=1", "layers": "", "version": "1.3.0", "nur_bericht": true}, "biotope": {"url": "https://www.geoportal.hessen.de/mapbender/php/wms.php?inspire=1&layer_id=58722&withChilds=1", "layers": "", "version": "1.3.0", "nur_bericht": true}},
  "MV": {"wsg": {"url": "https://umweltkarten.lung-mv.de/dienste/wg_schutzgebiete", "layers": "", "version": "1.3.0"}, "uesg": {"url": "https://umweltkarten.lung-mv.de/dienste/wg_schutzgebiete", "layers": "", "version": "1.3.0"}, "biotope": {"url": "https://www.umweltkarten.mv-regierung.de/script/mv_a2_biotope_wms.php", "layers": "", "version": "1.3.0"}},
  "NI": {"wsg": {"url": "https://www.umweltkarten-niedersachsen.de/arcgis/services/Hydro_wms/MapServer/WMSServer", "layers": "Trinkwasserschutzgebiete_(WSG)_nach_Schutzzone39147,Heilquellenschutzgebiete_(HQSG)_nach_Schutzzone19380", "titel": ["Trinkwasserschutzgebiete (WSG) nach Schutzzone", "Heilquellenschutzgebiete (HQSG) nach Schutzzone"], "version": "1.3.0"}, "uesg": {"url": "https://www.umweltkarten-niedersachsen.de/arcgis/services/HWSchutz_wms/MapServer/WMSServer", "layers": "Überschwemmungsgebiete_Verordnungsfläechen_Niedersachsen11182,vorläufig_gesicherte_Überschwemmungsgebiete_Niedersachsen45895", "titel": ["Überschwemmungsgebiete Verordnungsfläechen Niedersachsen", "vorläufig gesicherte Überschwemmungsgebiete Niedersachsen"], "version": "1.1.1"}, "biotope": {"url": "https://www.umweltkarten-niedersachsen.de/arcgis/services/Natur_wms/MapServer/WMSServer", "layers": "", "version": "1.3.0", "nur_bericht": true}},
  "NW": {"wsg": {"url": "https://www.wms.nrw.de/umwelt/wasser/wsg", "layers": "4,2", "version": "1.3.0"}, "uesg": {"url": "https://www.wms.nrw.de/umwelt/wasser/uesg", "layers": "", "version": "1.3.0"}, "biotope": {"url": "https://www.wms.nrw.de/umwelt/linfos", "layers": "", "version": "1.3.0"}},
  "RP": {"wsg": null, "uesg": null, "biotope": null},
  "SL": {"wsg": null, "uesg": null, "biotope": null},
  "SN": {"wsg": null, "uesg": null, "biotope": {"url": "https://luis.sachsen.de/arcgis/services/natur/gesetz_gesch_biotope/MapServer/WMSServer", "layers": "", "version": "1.3.0"}},
  "ST": {"wsg": null, "uesg": null, "biotope": null},
  "SH": {"wsg": null, "uesg": null, "biotope": null},
  "TH": {"wsg": null, "uesg": null, "biotope": null}
 }
};
