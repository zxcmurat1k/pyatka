# HornyHo Project Map

Last audited: 2026-12-14 | Branch: redisign | Base commit: eca00ba (code and documentation changes uncommitted)

## Stack and Runtime

| Area | Live contract |
|---|---|
| Runtime | Node.js; Express 4.22; EJS 7 |
| Database | `better-sqlite3`; `db/modforge.db`; startup schema in `db/schema.sql` and additions in `db/database.js` |
| Sessions | `express-session` using SQLite `sessions` table; 7-day cookie |
| Middleware | Helmet, `express-rate-limit`, Multer; auth and CSRF middleware in `server.js` |
| Mail | Nodemailer via `utils/mailer.js` |
| Static/templates | `public/`; EJS templates in `views/`; routes and middleware in `server.js` |

## SQLite Tables and Live Counts

The database has 13 application tables; `sqlite_sequence` is SQLite bookkeeping, not an application table.

| Table | Purpose |
|---|---|
| `users` | Accounts, roles, block state, password reset requirement |
| `categories` | Mod categories |
| `mods` | Mod records, availability, NSFW and game subcategory |
| `modpacks` | Saved user modpacks and their user-defined names |
| `modpack_items` | Mods and saved load order in each pack |
| `reviews` | User reviews and moderation state |
| `feedback` | Contact form submissions |
| `favorites` | User/mod favorites |
| `email_codes` | Registration and password reset OTP |
| `games` | Game directory |
| `game_subcategories` | Per-game subcategories |
| `sessions` | Express session store |
| `admin_audit_log` | Admin identity, action, target, details, and timestamp |

Post-cleanup audit on 2026-12-14: 0 mods, 20 retained games, and 41 `game_subcategories`. The database backup `db/modforge.db.bak_20261214_160140` was created before the transaction. Deleted 21 mods, 3 favorites, 7 reviews, 12 `modpack_items`, 30 games, and 30 game subcategories. All 5 `modpacks` were retained.

### Live `mods` Columns

`id`, `title`, `game_title`, `game_version`, `category_id`, `description`, `install_instructions`, `source_url`, `download_url`, `image_url`, `file_size_mb`, `downloads_count`, `is_available`, `created_at`, `is_nsfw`, `subcategory_slug`. `download_url` is nullable and is added to existing databases by an idempotent `ALTER TABLE` startup check. `source_url` remains required.

### Retained 20 Games by `id ASC`

The positions below reflect `ORDER BY id ASC LIMIT 20`, not contiguous IDs. ID 1 / slug `436643` is an anomalous numeric game name; it remains because it is included by the specified retention rule.

| Position | ID | Name | Slug |
|---:|---:|---|---|
| 1 | 1 | 436643 | `436643` |
| 2 | 2 | Baldur's Gate 3 | `baldurs-gate-3` |
| 3 | 3 | Cities: Skylines | `cities-skylines` |
| 4 | 4 | Cyberpunk 2077 | `cyberpunk-2077` |
| 5 | 5 | Grand Theft Auto V | `grand-theft-auto-v` |
| 6 | 6 | Minecraft | `minecraft` |
| 7 | 7 | S.T.A.L.K.E.R.: Call of Pripyat | `s-t-a-l-k-e-r-call-of-pripyat` |
| 8 | 8 | Stardew Valley | `stardew-valley` |
| 9 | 9 | Terraria | `terraria` |
| 10 | 10 | The Elder Scrolls V: Skyrim | `the-elder-scrolls-v-skyrim` |
| 11 | 11 | The Witcher 3: Wild Hunt | `the-witcher-3-wild-hunt` |
| 12 | 12 | Deadlock | `deadlock` |
| 13 | 14 | Skyrim SE | `skyrim-se` |
| 14 | 18 | Grand Theft Auto VI | `grand-theft-auto-vi` |
| 15 | 19 | Dota 2 | `dota-2` |
| 16 | 20 | Elden Ring | `elden-ring` |
| 17 | 21 | Counter-Strike 2 | `counter-strike-2` |
| 18 | 22 | World of Warcraft | `world-of-warcraft` |
| 19 | 23 | Marvel Rivals | `marvel-rivals` |
| 20 | 24 | Fortnite | `fortnite` |

Only the first 20 rows by `id ASC` remain (IDs 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 18, 19, 20, 21, 22, 23, 24). The other 30 game rows and their 30 subcategories were deleted. No `mods`, favorites, reviews, or `modpack_items` remain; 5 `modpacks` remain intact. The game-reference inventory is `game_subcategories.game_id` plus the now-empty string-valued `mods.game_title`.

`db/database.js` now seeds the exact retained IDs (1–12, 14, 18–24), deletes other game rows and subcategories at startup, and recalculates each retained game's downloads from available mod rows. No sample mods are inserted; with 0 mods, game totals remain 0. ID 1 / slug `436643` remains because it is part of the literal first-20 rule.

### Catalog, Builder, and Homepage Motion

The homepage showcase uses the database's real available SFW mods and their real `downloads_count`; when the result set is empty, the heading chooses a neutral label at random rather than claiming the empty set is popular. The homepage's rotating/float animations are removed from its preview/background layers; the separate text marquees remain intentional motion. Header, catalog, and builder top spacing is controlled by the `.pill-navbar-wrap`, `.pill-navbar`, `.interior-main.catalog-main`, `.interior-main.builder-page`, `.catalog-topbar`, and `.builder-page-stack` rules in `public/css/style.css`. The catalog heading precedes the sort/view row; the builder heading remains left-aligned above its guide.

## Global `res.locals`

| Name | Value |
|---|---|
| `csrfToken` | Per-session random 32-byte hex token |
| `user` | Session user object or `null` |
| `cartCount` | Session cart length, or `0` |
| `appName` | `HornyHo` |
| `registrationClosed` | User count is at least `MAX_USERS` |
| `categories` | All category rows |
| `currentPage` | `index`, `catalog`, `builder`, `contacts`, `admin`, `profile`, `login`, or empty string |
| `nsfwAgeVerified` | Whether the session passed the 18+ birth-date check; only this boolean is stored |

## HTTP Endpoints (49)

All requests use the global rate limiter. POST requests use CSRF validation except multipart requests; `/admin/mods` has explicit CSRF validation. Auth/contact POST routes also use the auth limiter. `requireAuth` rechecks blocked status, and `requireAdmin` rechecks the current database role and block state on each request.

| Method | Path | Middleware | View or action |
|---|---|---|---|
| POST | `/nsfw/confirm` | CSRF | Validate birth date as 18+; store only session verification state and redirect locally |
| GET | `/` | — | Render `index`; up to six popular available SFW mods |
| GET | `/catalog` | — | Render game catalog in SFW by default; 18+ filter requires session age verification |
| GET | `/catalog/:gameSlug` | — | Render game mods in SFW by default; 18+ filter requires session age verification |
| GET | `/mods/:id` | — | Render mod details; age confirmation for NSFW content |
| POST | `/mods/:id/reviews` | `requireAuth`, CSRF | Create review |
| GET | `/about` | — | Redirect to `/#about` |
| GET | `/faq` | — | Redirect to `/#guides` |
| GET | `/privacy` | — | Redirect to `/#data` |
| GET | `/contacts` | — | Redirect to `/#contacts` (or sent confirmation anchor) |
| POST | `/contacts` | CSRF, auth limiter | Validate and store feedback |
| GET | `/login` | — | Render login |
| POST | `/login` | CSRF, auth limiter | Authenticate and create session |
| GET | `/register` | — | Render registration form or closed state |
| POST | `/register` | CSRF, auth limiter | Validate form, create registration OTP and render it on-page |
| POST | `/register/verify` | CSRF, auth limiter | Verify registration OTP and create user |
| GET | `/forgot-password` | — | Render OTP request step |
| POST | `/forgot-password` | CSRF, auth limiter | Create and send password reset OTP |
| POST | `/forgot-password/verify` | CSRF, auth limiter | Verify reset OTP and update password |
| GET | `/logout` | `requireAuth` | Render logout confirmation |
| POST | `/logout` | CSRF | Destroy session and redirect home |
| GET | `/profile` | `requireAuth` | Render saved modpacks and favorites |
| POST | `/profile/modpacks/:id/delete` | `requireAuth`, CSRF | Delete an owned modpack and its saved items |
| POST | `/profile/password` | `requireAuth`, CSRF | Validate and update password |
| POST | `/favorites/toggle/:id` | `requireAuth`, CSRF | Toggle favorite and return to the current page |
| GET | `/modpack` | — | Render session cart |
| POST | `/modpack/add/:id` | CSRF | Add valid mod ID to session cart and return to the current page |
| POST | `/modpack/remove/:id` | CSRF | Remove mod ID from session cart |
| POST | `/modpack/checkout` | `requireAuth`, CSRF | Save named modpack and items |
| GET | `/admin` | `requireAdmin` | Dashboard metrics, review moderation, feedback, and recent audit actions |
| GET | `/admin/games` | `requireAdmin` | Search games; edit games, categories, and subcategories |
| POST | `/admin/games/create` | `requireAdmin`, CSRF | Create game |
| POST | `/admin/games/:id/update` | `requireAdmin`, CSRF | Update game and synchronize its mod game titles |
| POST | `/admin/games/:id/subcategories` | `requireAdmin`, CSRF | Create game subcategory |
| POST | `/admin/subcategories/:id/update` | `requireAdmin`, CSRF | Update subcategory and associated mod slugs |
| POST | `/admin/categories/create` | `requireAdmin`, CSRF | Create mod category |
| POST | `/admin/categories/:id/update` | `requireAdmin`, CSRF | Update category metadata |
| GET | `/admin/mods` | `requireAdmin` | Search and filter mods |
| POST | `/admin/mods/:id/update` | `requireAdmin`, CSRF | Update mod metadata |
| POST | `/admin/mods/:id/availability` | `requireAdmin`, CSRF | Toggle mod availability |
| GET | `/admin/users` | `requireAdmin` | Search users and inspect role/account status |
| POST | `/admin/users/:id/role` | `requireAdmin`, CSRF | Change user/admin role, protecting self and last active admin |
| POST | `/admin/users/:id/status` | `requireAdmin`, CSRF | Toggle account block state, protecting self and last active admin |
| GET | `/admin/activity` | `requireAdmin` | View the latest 100 administrator audit events |
| POST | `/admin/mods` | `requireAdmin`, Multer, CSRF, image validation | Create mod and optional uploaded image |
| POST | `/admin/mods/delete/:id` | `requireAdmin`, CSRF | Delete mod and related rows |
| POST | `/admin/reviews/:id/approve` | `requireAdmin`, CSRF | Approve review |
| POST | `/admin/reviews/:id/delete` | `requireAdmin`, CSRF | Delete review |
| POST | `/admin/feedback/:id/process` | `requireAdmin`, CSRF | Toggle feedback status |
| POST | `/admin/feedback/:id/delete` | `requireAdmin`, CSRF | Delete feedback |

Unknown paths render `views/error.ejs` with HTTP 404; the error middleware renders HTTP 500.

### View Inventory and Link Coverage

There are no separate route modules; HTTP routes are registered in `server.js`. The 50 endpoints above include the four two-method `app.route()` chains. Main navigation links the catalog and builder; the account icon links to login or authenticated profile, and admins get an admin link. The authenticated logout icon opens a confirmation page with a CSRF-protected POST form. Footer FAQ and contacts links lead to homepage anchors.

| View(s) | Route/render use and discoverability |
|---|---|
| `views/index.ejs` | `GET /`; homepage, section links and contact form |
| `views/catalog.ejs` | `GET /catalog`; top navigation |
| `views/game_mods.ejs` | `GET /catalog/:gameSlug`; reached from game cards in catalog/home |
| `views/mod_details.ejs` | `GET /mods/:id`; reached from mod cards, lists, and related-mod links |
| `views/modpack_builder.ejs` | `GET /modpack`; top navigation and homepage |
| `views/profile.ejs` | `GET /profile`; authenticated account link; saved modpacks can be deleted by their owner |
| `views/logout_confirm.ejs` | `GET /logout`; authenticated logout trigger, confirm by CSRF-protected POST or cancel to profile |
| `views/login.ejs`, `views/register.ejs`, `views/forgot_password.ejs` | Auth routes; registration is included through login tabs, password reset through its login link |
| `views/admin/dashboard.ejs`, `games.ejs`, `mods.ejs`, `users.ejs`, `activity.ejs` | Admin-guarded routes; dashboard links and `views/admin/_navigation.ejs`; create/edit forms keep CSRF and existing field names and now accept `download_url` alongside `source_url` |
| `views/error.ejs` | 404 and 500 error handlers; not a normal navigation page |
| `views/partials/header.ejs`, `footer.ejs`, `social_links.ejs`, `views/admin/_navigation.ejs` | Included partials, not route pages |

`views/contacts.ejs` and `views/generic.ejs` are currently not passed to `res.render()`. `/contacts` POST is served by the form embedded on the homepage; `/contacts` GET redirects to that section. `/about`, `/faq`, and `/privacy` are redirect endpoints, not independent pages; no direct `/about` or `/privacy` menu link was found. FAQ is footer-linked. Dynamic game and mod detail routes are not top-level menu links but are linked from catalog/content cards.

The route paths and HTTP endpoint count did not change. The mod create/edit forms validate source/download destinations as absolute HTTP(S) URLs without embedded credentials. `views/mod_details.ejs` displays download as the primary link and source immediately below it; both open in a new tab with `noopener noreferrer`.

### Image Delivery Audit (2026-12-14)

Express serves `/images/*` from `public/images/` (7-day cache), `/uploads/*` from `public/uploads/`, and other static files from `public/`. The tracked/static tree contains 33 image files outside runtime uploads: 2 game SVGs, 4 hero files, 10 icon SVGs, 10 mod JPGs, 5 builder UI WEBPs, and 2 root PNGs. Filenames are lowercase; Linux path resolution is case-sensitive.

The 21 broken mod-image references identified before cleanup were removed along with their mod rows; the live `mods` table is now empty, so there are no active broken `mods.image_url` paths. Static files were not moved or renamed. `games.cover_url` remains empty for all 20 retained games. Startup assigns `/images/games/<slug>.webp` only when that exact file exists; the catalog resolver searches `games/vertical` and `games/tiles` for `.webp`, `.png`, `.jpg`, or `.jpeg`, and those directories currently contain only `.gitkeep`. The existing `cyberpunk.svg` and `skyrim.svg` are not resolver-supported cover files.

For future entries, the admin create form defaults to the existing `/images/logo.png` asset or accepts an uploaded cover; any chosen static path must match an existing file's case and extension. No new or unsupported game-cover URL is generated. The local workstation could not be inspected, so the localhost/server discrepancy remains unverified.

### Download and Source Links

`mods.download_url` is nullable; it is in `db/schema.sql` and added to existing databases by an idempotent `ALTER TABLE` check in `db/database.js`. The existing `source_url` column, route paths, and its form name remain unchanged. `/admin` create and `/admin/mods/:id/update` edit forms accept `download_url` and `source_url`; the server validates both as credential-free HTTP(S) URLs and preserves CSRF middleware/hidden inputs. `views/mod_details.ejs` shows a large download link and a smaller source link directly underneath; both open in a new tab with `rel="noopener noreferrer"`. There are currently 0 mods, ready for manual catalog entry.

### Mod Catalog Cleanup

The approved cleanup transaction deleted 21 mods and their dependent 3 favorites, 7 reviews, and 12 `modpack_items`. All 5 `modpacks` were left intact. The timestamped pre-mutation backup is `db/modforge.db.bak_20261214_160140`. The 30 extra games and their 30 subcategories were also deleted; post-transaction FK check returned no violations.

## Limits and Configuration

| Setting | Live value |
|---|---|
| `PORT` | `Number(process.env.PORT) || 3000` |
| `MAX_USERS` | `50` |
| Request bodies | URL-encoded and JSON limits: `1mb` each |
| Uploads | `public/uploads/`; maximum 1 file and `5 MiB`; `.jpg`, `.jpeg`, `.png`, `.webp`; extension, MIME and magic-byte validation |
| Global rate limit | `120` requests per `60s` |
| Auth/contact POST rate limit | `15` requests per `15m` |
| OTP | 10-minute lifetime, 60-second cooldown, maximum 5 attempts |
| Session cookie | 7 days; `httpOnly`, `sameSite=lax`, `secure` in production |
| Proxy | `trust proxy = 1` in production |
| Helmet | Enabled; CSP and COEP disabled in app configuration |

Environment variable names referenced in code (values intentionally omitted): `ADMIN_BOOTSTRAP_PASSWORD`, `HORNYHO_DB_PATH`, `MAIL_DEV_PREVIEW`, `NODE_ENV`, `PORT`, `SESSION_SECRET`, `SMTP_FROM`, `SMTP_HOST`, `SMTP_PASS`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`.
