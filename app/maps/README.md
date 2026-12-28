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
