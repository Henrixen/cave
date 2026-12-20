# Cave — Min vinkjeller

Standalone Next.js / Supabase application migrated from the previous Cave prototype.
The existing cellar interface, catalogue, scanner, grape and region atlas, aroma
wheel, aging and taste guides, all four vintage visualizations, external wine
search, personal ratings, wishlist and history are retained.

## 1. Database — one additional migration

You already ran `schema.sql` (the original 23 cave_* tables).
**Do not run schema.sql again.** In your existing Supabase project's SQL Editor:

1. Copy the entire **supabase-app-migration.sql** into a new query and Run.
   This adds an authenticated, revision-safe compatibility layer for the
   original app and synchronizes the relational tables in one transaction.
2. Optional: run **supabase-reference-seed.sql** to populate the shared
   countries, regions, appellations, grapes, aromas and relationships with Cave's
   existing educational reference material. This does not import commercial
   catalogues or external vintage ratings. The current atlas and vintage guide
   use the bundled content; the reference tables are ready for future DB-driven
   content management.

The base schema and migration need standard Supabase PostgreSQL 15+.
If you are setting up a brand-new database, run schema.sql first.
Both the base schema and additional migration were tested using a local
PostgreSQL engine with mock Supabase auth and storage roles; no live migration
was run against your project.

### Data architecture

- `cave_app_state` is the existing UI's compatibility snapshot and revision
  coordinator. The transactional RPC `cave_save_app_state` updates it and the
  normalized private wine/vintage, inventory, barcode, current tasting rating,
  photo metadata, wishlist and selected external ID tables together.
- `cave_inventory_history` is the actual append-only stock audit trail generated
  by the original trigger. An import retains previous UI history inside the
  portable snapshot, while the SQL audit starts with imported balances.
- The snapshot is Cave's UI source of truth. Do not manually change projected
  inventory rows and expect the app to see them; use the app. New direct DB
  integration should use the same RPC or a later migration to relational reads.
- Photos are uploaded into the private `cave_photos` bucket under the user's
  UUID and displayed through signed URLs. Removed images can remain as orphaned
  private files; clean them up only after verifying there are no references.
- An app reset zeroes stock and clears the current UI register/notes/wishlist.
  Existing SQL inventory audit rows are retained for accountability.
- Each account has one default cellar in this UI; the database supports more.

## 2. Create a login (private app)

Supabase dashboard → Authentication → Users → Add user.
Create your email/password account and confirm its email in the dashboard.
Disable public signups in the authentication settings (Cave uses existing users
only). There is no public signup button in the app. Use a strong unique password.
Do not place your password in GitHub, environment variables, or the application.
New accounts start with an empty cellar, not example inventory.

## 3. GitHub

Create a new **private** repository named cave. Upload the CONTENTS of this ZIP
directly to that repository (app/, lib/, public/, package.json, etc. at root).
Include hidden .env.example and .gitignore if possible.
Do NOT upload node_modules, .next, .env.local, API secrets or passwords.

## 4. Vercel

Add New Project → Import Git Repository → select cave.
Framework should be detected as Next.js. Leave root directory at the repository
root. Use Node 22+ (Vercel's supported Node LTS).

Project → Settings → Environment Variables:

| Variable | Value |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | Your project URL (already included as public fallback) |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Your publishable key (already included as public fallback) |
| SUPABASE_SECRET_KEY | Supabase **secret** key, sb_secret_... (server only; for API logs) |
| WINEAPI_API_KEY | Your WineAPI key (server only) |
| WINEVERY_API_KEY | Your WineVery key (server only) |
| CAVE_ALLOWED_EMAILS | Exact email you use to sign in (comma-separated if more than one) |

A legacy SUPABASE_SERVICE_ROLE_KEY also works instead of SUPABASE_SECRET_KEY.
The app works for personal cellar management without any wine or Supabase server
secret; external providers remain disabled until their secret and your allowed
email are set. The server verifies Supabase JWTs and checks CAVE_ALLOWED_EMAILS
before using any external API quota. The Supabase secret enables shared provider
usage logging; do not give it a NEXT_PUBLIC_ prefix. Never commit any secret.
Set the environment variables for Production (and Preview only if you intend to
use/test preview). Deploy or redeploy after changing them.

## 5. Install on iPhone

Open the deployed Vercel URL in Safari. Share → Add to Home Screen → Open as Web
App → Add. The manifest and standalone icons are included. Camera permissions
are requested only when you initiate scanning. iOS browser barcode support
varies; a local EAN decoder and manual barcode/text entry are available.
The app needs a connection for normal operation. A service worker can show an
offline notice but never caches private cellar or API responses.

## 6. Move your current cellar

Open the older ChatGPT-hosted Cave app → Settings → Export backup.
Open your new Vercel Cave → sign in → Settings → Import backup.
Review the import confirmation. That preserves custom wines, quantities,
your ratings, wishlist and UI history. If the backup contains illustrative
example stock, decide whether to keep it or start empty. The old app and its
data are not altered by this package.

## 7. WineAPI/WineVery

Local catalogue/barcode searches and registering a known bottle out do not use
external credits. Use the explicit global search button (WineAPI first; WineVery
fallback), select the correct profile/vintage and confirm in the editable form.
Only selected user-confirmed facts and provider IDs are stored; external ratings
are fetched on demand, not saved as a bulk cache. The free plans do not include
automatic label-photo recognition. Missing coverage remains unknown.
Settings shows configured-provider status and logged usage (WineAPI calls today
UTC; WineVery successful one-credit searches/details this month UTC). These are
the app's recorded calls, not guaranteed to include usage outside Cave.
Provider-reported quota is also shown where available.

## Local development

Copy .env.example to .env.local, fill server-only values as needed.
Use Node 22+.

    npm ci
    npm run dev

Production build: `npm run build`, then `npm start`.
Type checking: `npm run typecheck`.

No live Supabase auth session or live wine API keys were available during the
build, so complete one test login, sample bottle registration, reload on another
device, and a single external lookup after deployment.
