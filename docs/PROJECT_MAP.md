# HornyHo Project Map

Last synced: 2026-12-01 | Branch: redisign | Commit: 8f61f68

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

The database has 12 application tables; `sqlite_sequence` is SQLite bookkeeping, not an application table.

| Table | Purpose |
|---|---|
| `users` | Accounts, roles, block state, password reset requirement |
| `categories` | Mod categories |
| `mods` | Mod records, availability, NSFW and game subcategory |
| `modpacks` | Saved user modpacks |
| `modpack_items` | Mods and saved load order in each pack |
| `reviews` | User reviews and moderation state |
| `feedback` | Contact form submissions |
| `favorites` | User/mod favorites |
| `email_codes` | Registration and password reset OTP |
| `games` | Game directory |
| `game_subcategories` | Per-game subcategories |
| `sessions` | Express session store |

Read-only audit on 2026-12-01: 21 active mods (`is_available = 1`), 50 games, and 71 `game_subcategories`.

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

## HTTP Endpoints (34)

All requests use the global rate limiter. POST requests use CSRF validation except multipart requests; `/admin/mods` has explicit CSRF validation. Auth/contact POST routes also use the auth limiter. `requireAuth` and `requireAdmin` are listed where applied.

| Method | Path | Middleware | View or action |
|---|---|---|---|
| POST | `/nsfw/confirm` | CSRF | Store age confirmation; redirect to a local path |
| GET | `/` | — | Render `index`; up to six popular available SFW mods |
| GET | `/catalog` | — | Render game catalog; search, genre and sort; legacy game-query redirect |
| GET | `/catalog/:gameSlug` | — | Render game mods, subcategories, filters and sort |
| GET | `/mods/:id` | — | Render mod details; age confirmation for NSFW content |
| POST | `/mods/:id/reviews` | `requireAuth`, CSRF | Create review |
| GET | `/about` | — | Render `generic` |
| GET | `/faq` | — | Render `generic` |
| GET | `/privacy` | — | Render `generic` |
| GET | `/contacts` | — | Render contact form |
| POST | `/contacts` | CSRF, auth limiter | Validate and store feedback |
| GET | `/login` | — | Render login |
| POST | `/login` | CSRF, auth limiter | Authenticate and create session |
| GET | `/register` | — | Render registration form or closed state |
| POST | `/register` | CSRF, auth limiter | Validate form and send registration OTP |
| POST | `/register/verify` | CSRF, auth limiter | Verify registration OTP and create user |
| GET | `/forgot-password` | — | Render OTP request step |
| POST | `/forgot-password` | CSRF, auth limiter | Create and send password reset OTP |
| POST | `/forgot-password/verify` | CSRF, auth limiter | Verify reset OTP and update password |
| POST | `/logout` | CSRF | Destroy session and redirect home |
| GET | `/profile` | `requireAuth` | Render saved modpacks and favorites |
| POST | `/profile/password` | `requireAuth`, CSRF | Validate and update password |
| POST | `/favorites/toggle/:id` | `requireAuth`, CSRF | Toggle favorite |
| GET | `/modpack` | — | Render session cart |
| POST | `/modpack/add/:id` | CSRF | Add valid mod ID to session cart |
| POST | `/modpack/remove/:id` | CSRF | Remove mod ID from session cart |
| POST | `/modpack/checkout` | `requireAuth`, CSRF | Save modpack and items |
| GET | `/admin` | `requireAdmin` | Render admin dashboard |
| POST | `/admin/mods` | `requireAdmin`, Multer, CSRF, image validation | Create mod and optional uploaded image |
| POST | `/admin/mods/delete/:id` | `requireAdmin`, CSRF | Delete mod and related rows |
| POST | `/admin/reviews/:id/approve` | `requireAdmin`, CSRF | Approve review |
| POST | `/admin/reviews/:id/delete` | `requireAdmin`, CSRF | Delete review |
| POST | `/admin/feedback/:id/process` | `requireAdmin`, CSRF | Toggle feedback status |
| POST | `/admin/feedback/:id/delete` | `requireAdmin`, CSRF | Delete feedback |

Unknown paths render `views/error.ejs` with HTTP 404; the error middleware renders HTTP 500.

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
