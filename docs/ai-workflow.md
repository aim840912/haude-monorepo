# AI-Assisted Development Workflow

Haude Tea was built by one developer working with [Claude Code](https://docs.anthropic.com/en/docs/claude-code). This page explains how AI-written code is kept planned, tested, reviewed and gated, and points to the files in this repository where each part can be checked.

The core idea: **rules guide the AI, gates enforce.** Written instructions tell the agent how to work at each stage; CI and hooks run every time and cannot be skipped by the agent.

---

## At a glance

| Fact | How to verify |
|------|---------------|
| 127 commits carry a `Co-Authored-By: Claude` trailer | `git log -i --grep='co-authored-by: claude' --oneline \| wc -l` (the trailer was used Jan–Mar 2026; later commits omit it, so this undercounts) |
| 4 agent instruction files, 1,162 lines | [`CLAUDE.md`](../CLAUDE.md), [`apps/web/CLAUDE.md`](../apps/web/CLAUDE.md), [`apps/api/CLAUDE.md`](../apps/api/CLAUDE.md), [`apps/admin/CLAUDE.md`](../apps/admin/CLAUDE.md) |
| 22 recorded mistakes, each turned into a rule | "專案特定錯誤" (project-specific mistakes) section of [`CLAUDE.md`](../CLAUDE.md) |
| 3-job CI gate on every code push (docs-only changes skip it) | [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) — build only runs after lint/type-check/audit and tests pass |
| 100+ test files (unit, API e2e, Playwright) | `git ls-files \| grep -E '\.(spec\|test)\.tsx?$'` |

---

## The loop

```mermaid
flowchart LR
  A[Request] --> B[Plan] --> C[Implement] --> D[Test] --> E[Review] --> F[Ship] --> G[Learn]
  G -. every correction becomes a rule .-> A
```

| Stage | What guides the AI | What enforces it | Where to look |
|-------|--------------------|------------------|---------------|
| **Plan** | Plan Mode for cross-file changes; an impact table says which apps a change touches and in what order to verify them | — | `CLAUDE.md` → "跨專案協作指南" (cross-project guide) |
| **Implement** | Per-app instruction files: shared types live in `packages/types`, server-safe imports, API version kept in one place | Hooks (personal layer): auto-format after edits, block edits to `.env` and credential files, regenerate the Prisma client when the schema changes | `apps/*/CLAUDE.md` |
| **Test** | E2E (Playwright) and load-test (k6) guide; production smoke test runs in WebKit to catch third-party-cookie bugs that Chrome hides | CI `test` job: unit tests + API e2e tests | [`docs/TESTING.md`](TESTING.md) (Chinese), [`apps/web/e2e/smoke-prod/`](../apps/web/e2e/smoke-prod/) |
| **Review** | Findings from a full security review, with the reasoning, rejected alternatives and pitfalls behind each design decision | CI `pnpm audit --audit-level=high`; dedicated review agents (personal layer) | [`docs/security-decisions.md`](security-decisions.md) (Chinese) |
| **Ship** | Deployment runbooks as project commands | CI `build` job depends on the other two; `git push` requires manual confirmation and `--no-verify` is blocked (personal-layer hooks) | [`.claude/commands/`](../.claude/commands/) (`db-check`, `deploy-fix`) |
| **Learn** | Every correction is written back as *symptom → cause → fix* | — (the rule is loaded into every future session) | `CLAUDE.md` → "專案特定錯誤" |

---

## Two layers

```
┌─────────────────────────── this repository (public) ───────────────────────────┐
│  CLAUDE.md files · .claude/commands/ · CI · tests · security decisions           │
│  → a teammate who clones the repo gets the same workflow                         │
└──────────────────────────────────────────────────────────────────────────────────┘
┌─────────────────────────── personal config (private) ───────────────────────────┐
│  cross-project rules · enforcement hooks · review / test sub-agents              │
│  → applies to every project I work on; not copied here                           │
└──────────────────────────────────────────────────────────────────────────────────┘
```

Project-specific knowledge stays in the repo so it travels with the code. Personal preferences stay out of it so they do not affect teammates.

---

## Corrections that became rules

Each of these started as a production incident or a wrong assumption by the agent, and is now a rule the agent reads before touching that area. All three are in [`CLAUDE.md`](../CLAUDE.md).

1. **Product pages returned 404 right after deploy.** The build pre-rendered 56 detail pages in parallel and hit the API rate limit; the old code treated `429` as "not found" and the 404 got cached. Fix: only `404` means not found ([`apps/web/src/lib/fetch-detail.ts`](../apps/web/src/lib/fetch-detail.ts)), and detail pages are generated on first visit instead of at build time.
2. **The API silently stayed on an old version.** A dependency upgrade needed Node 22's native WebSocket, but the container ran Node 20, so every deploy failed and the host kept the previous build. Local tests and CI could not catch it because the dependency is mocked. Fix: [`Dockerfile.api`](../Dockerfile.api) and CI moved to Node 22, plus a rule to compare a package's `engines.node` with the image before upgrading.
3. **A schema change caused ~20 minutes of 500 errors.** Production has no automatic migration step, and a passing type-check says nothing about the database. Rule: run `prisma migrate deploy` against production before pushing any `schema.prisma` change.

---

## Limits

- CI reports on every code push but does not block deployment: the hosting platforms deploy on push independently. From February to 2 December 2026 it ran 114 times and failed 44 times; the latest run passes.
- A stricter gate — the agent cannot end its turn until the unit tests pass — is in trial on another project (281 tests, ~8 s) and is not enabled here.
- The personal-layer configuration is private; this page describes what it does, not its contents.
