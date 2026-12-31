CAVE – FASTER LOGIN

Install in your current Cave project:
1. Copy the included app/ and lib/ files into the project, replacing the matching files. Keep the folder structure.
2. Deploy/redeploy on Vercel.
3. The included tests/login-speed-smoke.cjs is optional for running regression tests locally.

No SQL or new environment variables are required. The previous login diagnostics are included in route.ts, so that earlier diagnostic patch is not needed separately.

What changes:
- The login runtime and its outgoing connection are warmed while the PIN keypad is visible, with throttled HEAD requests. Warming never checks a PIN, reserves an attempt or creates an authentication session.
- The browser preconnects to Supabase.
- Once the server verifies the PIN, owner and authentication session, a read-only cellar request starts while the browser SDK installs/validates the session. These two requests previously ran sequentially.
- The home page reuses that read instead of starting another request. If the early read fails, normal loading is retried after SDK validation.
- The app stays locked until browser session validation succeeds. Supabase row-level access rules still apply to the cellar request. Tokens and cellar data are not persisted by the new bootstrap path.
- The existing attempt limit, owner checks and background locking remain in place.

Validation: production build and TypeScript passed. Offline tests cover warm-up without authentication side effects, authenticated RLS request headers, concurrent loading, remaining locked during validation, invalid PINs, failed sessions, existing map/login behavior, navigation and cellar actions.

This reduces avoidable waiting but does not make network authentication instantaneous. No live deployment timing or physical iPhone test was performed. Not deployed by this patch.
