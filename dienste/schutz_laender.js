/* Schutzgebiete der Länder (Modus Karten): Wasserschutz-, Überschwemmungsgebiete und gesetzlich geschützte Biotope.
   Der Inhalt zwischen den äußeren Klammern muss gültiges JSON bleiben, scripts/pruefen.py und die Action „Kartendienste prüfen“ lesen ihn.
   arten: Kategorie im Seitenfeld; suche = Wörter in Name oder Titel, mit denen die Action die Ebene im Dienst findet;
          katalog = Suchbegriff für den GDI-DE-Geodatenkatalog, wenn ein Land noch keinen Dienst hat.
   laender: je Land und Art ein WMS (layers leer = die Action sucht die Ebene), null = noch kein Dienst bekannt.
   Das Tool zeigt ein Land erst, wenn die Ebene bekannt ist (hier eingetragen oder von der Action gefunden). */
const SCHUTZ_LAENDER={
 "arten": {
  "wsg": {"name": "Wasserschutzgebiete (Länder)", "gruppe": "wasser", "recht": "§§ 51–53 WHG, Verordnungen der Länder",
   "suche": ["wasserschutzgebiet", "trinkwasserschutz", "wasserschutz", "wsg"], "katalog": "Wasserschutzgebiete"},
  "uesg": {"name": "Überschwemmungsgebiete festgesetzt (Länder)", "gruppe": "wasser", "recht": "§ 76 WHG, § 78 WHG",
   "suche": ["überschwemmungsgebiet", "ueberschwemmungsgebiet", "uesg", "üsg"], "katalog": "Überschwemmungsgebiete"},
  "biotope": {"name": "Geschützte Biotope (Länder)", "gruppe": "natur", "recht": "§ 30 BNatSchG i. V. m. Landesrecht",
   "suche": ["gesetzlich geschützte biotope", "geschützte biotope", "geschuetzte biotope", "biotop"], "katalog": "gesetzlich geschützte Biotope"}
 },
 "laender": {
  "BW": {"wsg": {"url": "https://rips-gdi.lubw.baden-wuerttemberg.de/arcgis/services/wms/UIS_0100007500200036_AGGR/MapServer/WMSServer", "layers": "", "version": "1.3.0"},
         "uesg": null, "biotope": null},
  "BY": {"wsg": {"url": "https://www.lfu.bayern.de/gdi/wms/wasser/wsg", "layers": "", "version": "1.3.0"},
         "uesg": {"url": "https://www.lfu.bayern.de/gdi/wms/wasser/ueberschwemmungsgebiete", "layers": "", "version": "1.3.0"},
         "biotope": {"url": "https://www.lfu.bayern.de/gdi/wms/natur/biotopkartierung", "layers": "", "version": "1.3.0"}},
  "BE": {"wsg": null, "uesg": null, "biotope": null},
  "BB": {"wsg": null, "uesg": null, "biotope": null},
  "HB": {"wsg": null, "uesg": null, "biotope": null},
  "HH": {"wsg": null, "uesg": null, "biotope": null},
  "HE": {"wsg": {"url": "https://www.geoportal.hessen.de/mapbender/php/wms.php?layer_id=47244&withChilds=1", "layers": "", "version": "1.1.1"},
         "uesg": null, "biotope": null},
  "MV": {"wsg": {"url": "https://umweltkarten.lung-mv.de/dienste/wg_schutzgebiete", "layers": "", "version": "1.3.0"},
         "uesg": {"url": "https://umweltkarten.lung-mv.de/dienste/wg_schutzgebiete", "layers": "", "version": "1.3.0"},
         "biotope": {"url": "https://www.umweltkarten.mv-regierung.de/script/mv_a2_biotope_wms.php", "layers": "", "version": "1.3.0"}},
  "NI": {"wsg": {"url": "https://www.umweltkarten-niedersachsen.de/arcgis/services/Hydro_wms/MapServer/WMSServer", "layers": "", "version": "1.3.0"},
         "uesg": {"url": "https://www.umweltkarten-niedersachsen.de/arcgis/services/Hydro_wms/MapServer/WMSServer", "layers": "", "version": "1.3.0"},
         "biotope": null},
  "NW": {"wsg": {"url": "https://www.wms.nrw.de/umwelt/wasser/wsg", "layers": "", "version": "1.3.0"},
         "uesg": {"url": "https://www.wms.nrw.de/umwelt/wasser/uesg", "layers": "", "version": "1.3.0"},
         "biotope": {"url": "https://www.wms.nrw.de/umwelt/linfos", "layers": "", "version": "1.3.0"}},
  "RP": {"wsg": {"url": "https://www.geoportal.rlp.de/mapbender/php/wms.php?inspire=1&layer_id=81925&withChilds=1", "layers": "", "version": "1.1.1"},
         "uesg": null, "biotope": null},
  "SL": {"wsg": null, "uesg": null, "biotope": null},
  "SN": {"wsg": null, "uesg": null, "biotope": null},
  "ST": {"wsg": null, "uesg": null, "biotope": null},
  "SH": {"wsg": null, "uesg": null, "biotope": null},
  "TH": {"wsg": null, "uesg": null, "biotope": null}
 }
};
