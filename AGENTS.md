# HornyHo Project Guide

## Project & Stack
- Project: HornyHo, `/var/www/pyatka`, Ubuntu host `qc-server`.
- Runtime: Node.js and Express 4.22.
- Templates: EJS 7.
- Database: `better-sqlite3`; SQLite file `db/modforge.db`.
- Sessions: `express-session`, stored in the SQLite `sessions` table.
- Security and uploads: `helmet`, `multer`, `bcryptjs`.
- Email: `nodemailer`.
- Application routes and middleware are in `server.js`.
- Database schema and startup additions are in `db/schema.sql` and `db/database.js`.
- Static files are served from `public/`; view templates are in `views/`.
- The package manifest is `package.json`; it may define no npm scripts.
- Runtime configuration is read from environment variables; never inspect secret values.
- Production session storage is SQLite-backed; do not replace it without an explicit ticket.

## Verify & Ops Commands
- Syntax check: `node --check server.js && node --check db/database.js && node --check utils/mailer.js`
- Back up the database before any schema/data migration:
  `cp db/modforge.db db/modforge.db.bak_$(date +%Y%m%d_%H%M%S)`
- Restart app ONLY:
  `pm2 restart hornyho && pm2 status && pm2 logs hornyho --lines 15 --nostream`
- Git check: `git --no-pager status -sb && git --no-pager branch -a -vv`
- Run the requested targeted checks before committing documentation or code.
- After an explicitly requested restart, verify the expected local HTTP endpoint.
- Review staged paths with `git --no-pager diff --cached --stat` before commit.
- Push only when the ticket explicitly requests publication.

## Hard Do / Don't Guardrails
- NEVER drop, wipe, or reset `db/modforge.db`; current baseline is 0 mods and the exact 20 retained game IDs are 1–12, 14, and 18–24. Startup prunes other games and recalculates game downloads from available mod rows.
- Schema/data changes require a `.bak` copy first and may use ONLY `ALTER TABLE` or `CREATE TABLE IF NOT EXISTS`.
- NEVER touch, stop, or restart `tuna-tunnel`.
- NEVER read, print, or edit `.env`.
- NEVER commit directly to `main` or `old-design`; use the active task branch.
- Static files live ONLY in `public/`; legacy `assets/` is deleted and must never be recreated.
- Preserve `_csrf` hidden inputs, form field `name` attributes, and `res.locals` contracts on every POST form.
- Never scan `node_modules/`, `db/*.db`, `db/*.bak*`, or `public/uploads/`.
- Never hand-code crude SVG paths; reuse `public/images/icons/` or clean SVG assets.
- Keep changes limited to the exact ticket scope; do not make unrelated refactors.
- Never use destructive Git commands to discard existing work.
- Never use recursive wildcard deletion or cleanups with unresolved targets.
- Do not add credentials, tokens, or secret values to source or documentation.
- Do not run database initialization or migration commands against production without an approved migration ticket.
- Treat user uploads as runtime data; do not enumerate or inspect their contents.
- Preserve existing ownership and branch boundaries when staging changes.
- Report pre-existing problems separately; do not silently broaden the ticket.
- Surface command errors and verify the requested behavior before reporting completion.
- Keep download counts database-backed (0 when there are no downloads); do not fabricate counts or popularity labels for empty results. Homepage background layers stay static; tune header/catalog/builder spacing in `public/css/style.css`.

## Reference Pointers
- Architecture, 13 SQLite tables, 48 HTTP endpoints, `res.locals`, and limits: `docs/PROJECT_MAP.md`.
- Live branches, team (`zxcmurat1k`, `romka599`, `ivanus`, `fata`), and bug tracker: `docs/TEAM_SYNC.md`.
- Image slots and cover specifications: `docs/ASSETS_MANIFEST.md`.
