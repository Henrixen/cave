# Cave – unified search, combined wine profiles and year handling

## Install
Upload this ZIP's contents to the existing repository root, preserving app/,
lib/ and tests/. Replace matching files, commit and let Vercel rebuild.
Go straight to this ZIP: it includes the previous Clean Search / Full Bottles
and Automatic Wine Images update files. No new packages, SQL or environment
variables are required. Existing Cave/Supabase setup and provider keys remain
necessary. Do not upload node_modules or .env files.

## New flow
- Home's duplicate Find wine entry becomes Search. The separate Search page has
  Cave / Web tabs; it is also in the sidebar and mobile navigation.
- Cave searches only your registered wine profiles and shows current stock.
  Web lets you browse wine information. Browsing does not change inventory;
  Use wine opens registration and Save wine confirms the addition.
- Add wine remains the intake/scanning flow. Its search field is now above the
  camera panel. The requested helper sentence below the camera is removed.
- Search state survives tab switches and opening/closing a wine profile.
  Existing scanner/history state and scroll restoration are retained.

## One profile per matching wine
- Matching records are combined automatically; there is no database/profile
  chooser and no source list in the results. Provider references remain internal.
- Matching handles accents, Ch./Château estate prefixes, duplicate producer names
  and explicit estate origin suffixes. Different cuvées, second wines, colours,
  countries and explicitly different bottle volumes stay separate. Ambiguous
  matches remain separate rather than guessing that two wines are identical.
- Opening a wine enriches up to one suitable record per provider using the existing
  cache and two-request concurrency limit. Partial provider failures retain other
  available information. Provider detail calls still count towards API quotas.
- A detail response must still match the wine identity before its facts/photo are
  accepted, even when the provider returns the expected record ID.
- Best available compatible fields and photos are combined. A rating keeps its
  actual provider and vintage scope; ratings are not averaged between sources.
  Exact-vintage ratings take priority over general ratings. Known conflicting
  vintages do not contribute tasting notes, ABV, images or vintage-specific rating.
- Saved source references contain IDs/provider/year/timestamp only; external rating
  payloads continue to be excluded from saved cellar records.

## Year handling
- Searching "chasse spleen 2015" carries 2015 into the result, profile and
  registration form. Provider name searches use the wine-name portion, avoiding
  missed matches when a provider does not support year search.
- A typed year is shown as selected when a provider has not confirmed it. It is
  never silently relabelled as a provider-confirmed vintage. The year remains
  editable; Unknown/NV can also be selected explicitly.
- Explicit years in product names are recognized when a separate year field is
  missing. Conflicting or absent information is not invented.
- Imported profiles with missing country/type no longer receive the manual form's
  default France/red values. The producer placeholder is now simply Producer.

## Photos
- Hent bilder is restored. It checks/retries up to twelve compatible image
  candidates per click with two concurrent workers. Visible hits retain bounded
  automatic lookup. Cached profile/image requests are reused.
- Matching source photos can be shared within the combined wine profile. Whole
  bottles use contain scaling in result rows and in the product view.
- Vinmonopolet's missing-photo silhouette can be returned as a successful image.
  A small authenticated endpoint compares it with the standard missing-product
  response, caches the outcome and removes confirmed silhouettes from the photo
  candidates. It accepts numeric product IDs only and fetches a fixed official
  host; it is not an arbitrary URL proxy. Checks are limited per user.
- If an image check is unavailable, an existing direct image remains displayable;
  a temporary checker outage does not suppress a usable photograph.
- An API cannot supply a photo it does not have. This update does not fabricate
  bottle photos, invent product IDs or scrape Vivino. Your own matching label
  photo can still be used as a labelled reference.

## Validation
Production build and TypeScript passed. Run the included offline regression
checks with: node tests/search-flow-smoke.cjs
They cover source combination, estate aliases and cuvée separation, year
propagation/Unknown selection, exact/general rating priority, rejection of wrong-
year facts, shared images, Hent bilder, combined detail requests, removal of the
provider chooser, back/history persistence, search-above-camera ordering,
Cave/Web browsing without stock writes, silhouette detection/caching, fixed-host
input checks, and removal of the year from outgoing provider name queries.

No production keys or authenticated live wine-provider requests were used.
A functioning local browser was unavailable. Visual layout and camera interaction
need confirmation on the deployed app. Public Vinmonopolet image requests from
this workspace were blocked with HTTP 403, so live image/silhouette behavior was
validated with fixtures, not claimed as a successful production photo lookup.

Source image documentation:
https://api.vinmonopolet.no/blog/product-images
WineVery's published schema (some profile/image/year fields may be absent):
https://www.winevery.com/api/openapi.json
