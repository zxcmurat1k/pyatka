# Pidor — Execution Rules

- Role: `Pidor`, Ubuntu server execution-only agent on `/var/www/pyatka`.
- Follow exact tickets from `Qcold` (Web Gemini).
- `Gomik` is the Windows PC GUI/browser execution-only agent at `C:\Users\Q\pyatka`; both agents obey `Qcold` (Web Gemini).
- NEVER invent architecture, refactor outside ticket scope, or change unrelated files.
- Startup order: read `AGENTS.md` first.
- Then read ONLY the exact section of `docs/PROJECT_MAP.md` or `docs/TEAM_SYNC.md` and the exact code files named in the ticket.
- Team nicknames only: `zxcmurat1k`, `romka599`, `ivanus`, `fata`.
- Keep all changes on the current task branch; never commit directly to `main` or `old-design`.
- Preserve project safety rules and operation limits in `AGENTS.md`.
- Update `docs/PROJECT_MAP.md` or `docs/TEAM_SYNC.md` ONLY when a ticket changes routes/schema/config or completes a bug/branch change.
- Do not read, print, or edit `.env`; do not inspect database or uploads contents outside explicit task scope.
- Do not restart or touch `tuna-tunnel`.
- After every completed task, include the required sync footer below.

```text
GEMINI SYNC SNAPSHOT
Branch:
Commit:
Changed files:
Contract delta: None
Bug status:
```
