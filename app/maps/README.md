World boundaries: Natural Earth, 1:110m admin-0 countries. Public domain.
Source: https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson
Terms: https://www.naturalearthdata.com/about/terms-of-use/
Converted to equirectangular SVG paths (720 × 360) with coordinates rounded to 2 decimals. Country counts are app inventory data; polygons are map context, not vineyard locations.

Interactive map update:
- Leaflet 1.9.4 (BSD-2-Clause) renders the existing Natural Earth country data,
  with pan, touch pinch, +/- controls and animated country/region focus.
- OSM Standard tiles: https://tile.openstreetmap.org/{z}/{x}/{y}.png
  Visible attribution links to https://www.openstreetmap.org/copyright .
  Light personal use only; no bulk downloading, offline prefetch, or hidden credit.
- The metropolitan French wine shape excludes French Guiana. France still has
  overseas territory in reality; this is a cellar wine-country view.
- wine-regions.json has 22 simplified geographic area outlines. It is NOT an
  official vineyard cadastre or a legal AVA/AOC/PDO boundary source.
  The per-feature `basis` field explains each administrative proxy.
- Piemonte, Toscana, Veneto: openpolis/geojson-italy, regional ISTAT/ISO names.
  https://github.com/openpolis/geojson-italy . CC BY 4.0, Copyright 2018–2021 Openpolis. Derived/simplified geometry.
- Gironde (Bordeaux), historical Bourgogne, Champagne's three principal
  departments, Alsace and historical Languedoc-Roussillon: IGN Admin Express
  2018 via https://github.com/gregoiredavid/france-geojson . Licence Ouverte
  https://www.etalab.gouv.fr/licence-ouverte-open-licence/ . Derived/simplified.
- California, Oregon, Washington, Sonoma and Napa counties: US Census county
  geometry via https://github.com/plotly/datasets/blob/master/geojson-counties-fips.json .
  US Census public data, dissolved by state where applicable and simplified.
- Other region/province outlines: geoBoundaries gbOpen, CC BY 4.0.
  https://www.geoboundaries.org/ and https://github.com/wmgeolab/geoBoundaries .
  Runfola et al. (2020), geoBoundaries: A global database of political
  administrative boundaries, PLOS ONE, doi:10.1371/journal.pone.0231866 .
- Simplification tolerance: 0.018 degrees, topology preserved; four decimals.
- Regions without a polygon use a distinctly circular approximate atlas point.
  Unknown/unmatched regions remain in the statistics; no location is invented.

Mapbox and appellation update (2026-12-29)
------------------------------------------
The statistics map now uses Mapbox GL JS, as verified in the saved Tankpos
AISMap(1).jsx source. It uses light-v11 / dark-v11, Mercator, no repeated world,
animated country/region/appellation focus, pinch zoom, navigation and fullscreen.
The public browser token must be set using NEXT_PUBLIC_MAPBOX_TOKEN in
Vercel, followed by a new build. No token value is stored in the source. A restricted replacement token must allow the Cave production URL. No secret
Mapbox token is shipped. Keep Mapbox/OpenStreetMap attribution visible.

The old 110m SVG remains solely for existing helper consumers/tests. The actual
Mapbox country layer loads public/maps/countries.geojson: Natural Earth 1:10m
admin-0 countries, topology-preserving simplification, metropolitan France only.
Small island components (< .001 square degrees) are omitted except each country's
largest component. Coordinates rounded to 4 decimals. Political map context,
not survey geometry. Source (public domain):
https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_admin_0_countries.geojson

France: 364 AOC geographic production areas, grouped by published appellation.
INAO, 2026-11-30, Licence Ouverte 2.0. This is the aire geographique dataset,
NOT the parcel cadastre or an individual premier-cru/climat boundary dataset.
https://www.data.gouv.fr/datasets/delimitation-des-aires-geographiques-des-siqo
https://static.data.gouv.fr/resources/delimitation-des-aires-geographiques-des-siqo/20261130-223424/2026-11-30-delim-aire-geographique-shp.zip
Group labels (Bordeaux, Bourgogne etc.) are editorial and do not change the
published AOC geometry. French region outlines in public/maps/regions.geojson
are unions of these AOC production areas, replacing the old department proxies.

Piemonte: 64 DOC/DOCG production zones from Regione Piemonte — Direzione
Agricoltura e Cibo. Dataset revision 2025-10-14. CC BY 4.0, derived/simplified.
Metadata:
https://geodati.gov.it/geoportale/visualizzazione-metadati/scheda-metadati?metadataid=r_piemon:bb722e24-ed1e-4b00-8fb0-6a205fbbda67
Download:
https://www.datigeo-piem-download.it/direct/Geoportale/RegionePiemonte/AGRICOLTURA/Aree_vini_DOC_DOCG/aree_produzione_vini.zip
Italian appellation coverage in this patch is Piemonte, not all of Italy.

USA: 276 current AVA features from UC Davis Library / DataLab's American
Viticultural Areas Digitizing Project, CC0. Retrieved 2026-12-29. Digitised
boundaries may contain documented substitutions; not a replacement for TTB's
legal boundary descriptions. Historical/removed boundaries are excluded.
https://ucdavislibrary.github.io/ava/data.html
https://github.com/UCDavisLibrary/ava/blob/master/avas_aggregated_files/avas.geojson

Production-zone geometry is simplified at .0008 degrees and rounded to 5
places. For the coloured fill only, smaller overlapping areas take precedence:
fillGeometry is a non-overlapping cartographic mosaic. The full original
simplified boundary is retained as feature.geometry for outlines and focus.
Colours are categorical area colours, not ratings or bottle-density measures.
Country density tint disappears entirely in country view; region fill is also
removed when appellation layers are active. White boundary casing, coloured
outlines and zoom-dependent labels separate areas from the base map.

Other regional outlines retain the administrative basis/credits above. Missing
outlines use explicitly approximate atlas points, never invented polygons.
Appellation bottle counts use current positive inventory and exact normalised
appellation names with a small explicit alias table; they are not inferred from
bottle coordinates, grape variety, colour or overlapping map area. Unknown or
unmatched appellation names remain in country/region totals.

Rebuild: download the source files above as .map-sources/world.json, inao.zip,
piemonte.zip, ava.json. Install Python shapely, pyproj and pyshp. From project
root run scripts/build-map-boundaries.py followed by
scripts/finalise-map-boundaries.py. Raw downloads are not shipped in the patch.
