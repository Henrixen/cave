# Cave: historical wine search archives

These are server-side, compressed factual catalogs. They are loaded on demand
by `lib/wine-archives.ts`, not imported into browser JavaScript. Next file tracing
explicitly includes them in `/api/wine-data`. No database migration is needed.

## X-Wines
- Original repository: https://github.com/rogerioxavier/X-Wines
- Official data folder linked by that repository:
  https://drive.google.com/drive/folders/1LqguJNV-aKh1PuWMVx5ELA61LPfGfuu_
- Original file: `XWines_Full_100K_wines.csv`, 100,646 catalog records.
- Data collected in 2022; recorded vintages are not a statement of current stock.
- Catalog facts imported: name, winery, country, region, grapes, pairings, ABV,
  body/acidity labels, elaboration and listed vintages. These are general wine
  facts, not technical specifications verified for each vintage.
- The 21-million-rating user log and the label ZIPs have NOT been imported.
  No ratings or bottle images have been fabricated from the catalog.
- The repository identifies its license as CC0-1.0. Required citation retained:
  de Azambuja, R. X.; Morais, A. J.; Filipe, V. (2023).
  X-Wines: A Wine Dataset for Recommender Systems and Machine Learning.
  Big Data and Cognitive Computing 7(1), 20. https://doi.org/10.3390/bdcc7010020

## Wine Tasting (Kaggle)
- https://www.kaggle.com/datasets/mysarahmadbhat/wine-tasting
- Original file: `winemag-data-130k-v2.csv`, 129,971 rows.
- Kaggle metadata: version 1, last updated 2021-09-11, CC0: Public Domain.
- Imported 119,737 records after removing exact duplicates of title/winery/
  points/variety/country/province/region_1.
- Only factual catalog fields and historical Wine Enthusiast points are retained.
  Review prose, taster names/social handles, historical USD prices are omitted.
- Wine Enthusiast points retain their /100 scale and source. They are never
  converted into a 5-star user rating or carried onto a different vintage.
- No full bottle-image collection exists in this CSV.

`manifest.json` records the raw input hashes, source-row counts and imported-row
counts. Rebuild with `scripts/build-wine-archives.py` and the two original CSVs.
Old datasets complement the current providers; they do not replace Vinmonopolet
product updates, current prices, or vintage-specific specifications.
