# ANCIENT V4: Repository and PR Audit

Date: 2026-12-28. The audit itself changed nothing. Fixes followed in [#83](https://github.com/D-engahmed/ancient/pull/83) and [#84](https://github.com/D-engahmed/ancient/pull/84).

**Audited revision:** `main` at `9c59a0a` (merge of PR #82). `main` has since moved to `3005e7a` (PR #81). The diff between the two touches only `package.json` files, `bun.lock` and `security.yml`, so the source findings below still apply.

**Evidence labels:** **[test]** reproduced by running code. **[code]** read in source, not executed. **[inference]** my judgement from evidence.

## 1. Access control

The audit found problems with who decides what the server may execute and who may see a run. Further work on the fix found more paths of the same kind than the audit first listed. They are addressed in [#84](https://github.com/D-engahmed/ancient/pull/84).

The details are left out of this public copy until that change is merged and deployed. Anyone running a server that others can reach should deploy it and rotate that server's secrets.

## 2. Functional defects

| # | Finding | Evidence | Action |
|---|---|---|---|
| F1 | **The CLI agent cannot write files or run commands.** It sends `allow: ["read"]` with a comment saying everything else goes to approval. The default policy *denies* write, exec and network; it does not ask. | `packages/cli/src/hooks/use-execution.ts:42,215`; `packages/infrastructure/src/security/approval.ts`. **[test]** write and bash returned "denied", consent asked 0 times (tool layer). | Default write and exec to `require-consent` for interactive clients. |
| F2 | **No conversation memory in the CLI path.** Only the latest text is sent; the hub calls `engine.run` with no history. | `use-execution.ts:211`; `hub.ts:211`. **[code]** | Decide: pass history, or state that each prompt is a fresh task. |
| F3 | Hooks and checkpoints live only on `/chat`, which the CLI no longer calls. Engine file writes are not covered by `/rewind`. | `routes/chat.ts`; `server/src/checkpoints/store.ts`; no checkpoint references in `packages/capabilities/src/files`. **[code]** | Do not port. Git worktrees replace this for the V4 slice. |
| F4 | Live executions are an in-memory map. `GET /executions/:id/events` returns 404 after a restart. Only lifecycle events are persisted; the text and tool events of the SSE stream go to the wire bridge alone, so the store cannot reproduce the stream or its `Last-Event-ID` sequence. | `server/src/executions/hub.ts`, `routes/executions.ts`. **[code]** | Persist the wire events with their `seq`, then serve replay from the store. |

## 3. Structure and state

| Package | Non-test files / LOC | Test files | Status |
|---|---|---|---|
| agent | 23 / 2214 | 0 | Partial. Tool execution described as not wired in `backends/router.ts` |
| benchmark | 6 / 902 | 1 | Retain: useful for the baseline experiment |
| capabilities | 26 / 1488 | 6 | Retain the `executeTool` pipeline |
| cli | 60 / 7607 | 3 | Implemented, with F1 and F2 |
| contracts | 7 / 857 | 1 | Retain |
| database | 6 / 268 | 1 | Implemented |
| execution | 7 / 1249 | 5 | Implemented |
| infrastructure | 22 / 1429 | 5 | Implemented |
| reliability | 4 / 213 | 1 | Implemented |
| server | 65 / 7436 | 16 | Implemented, duplicated paths |
| shared | 7 / 803 | 2 | Implemented |
| strategies | 12 / 1085 | 5 | Partial: `teams` and `arena` are `unwired` in `registry.ts` |
| vscode | 1 / 369 | 0 | Minimal |

**Data model:** `packages/database` defines Session, Message, ProviderConnection, ModelProvider, ModelCatalogEntry, AgentTeam, AgentDefinition, AgentExecution, AgentMessage, AgentCheckpoint, ExecutionEvent, ExecutionCheckpoint. A grep of `packages/*/src` found no use of the Agent* models or of ModelProvider and ModelCatalogEntry. Treat them as probably unused and confirm before removing.

**No concept of requirement, acceptance criterion, verification result or review exists anywhere in the code.** The "approval" code is per-tool consent only. The V4 thesis is, today, 0% implemented.

### Duplication
- Five model-call sites: `agent/src/backends/router.ts:111`, `execution/src/model.ts:152`, `server/src/routes/chat.ts:342`, `server/src/tools/task.ts:83`, `server/src/routes/extensions.ts:119`.
- Two tool sets: `server/src/tools/*` and `capabilities/src/*`.
- Two MCP clients: `server/src/mcp/client.ts` and `capabilities/src/mcp/client.ts`.
- Two agent systems: `packages/agent` (TeamOrchestrator) and `execution` plus `strategies`.

### Classification
| Class | Items |
|---|---|
| Retain | `contracts/src/execution.ts` (lifecycle including `waiting_approval`, typed events, idempotency key); `capabilities/src/core/execute.ts`; `execution/src/engine.ts` (bounded retry); durable event recorder; benchmark worktree harness; `resolveWithinCwd` |
| Fix | Access control (#84), F1, F4 |
| Freeze (no new work) | `/chat` path, `packages/agent`, strategies teams/arena, VS Code extension beyond the access-control fix |
| Candidate for removal, after confirming no user | `packages/agent` and `/agent` routes, duplicate server tools, unused models |
| Documentation only | All of V4; the README's six coordination protocols (the README itself notes multi-agent is intent) |

## 4. PR #82 and history

- **PR #82 is merged, not a draft.** Head `417a890`. It adds 757 lines in 6 documentation files: `docs/08-assumption-register/README.md`, `docs/README.md`, `docs/architecture/ancient-v4/{README,implementation-plan,provider-account-policy,upstream-and-license}.md`.
- **V4 has no code.** No Rust files exist.
- Its own status line: "implementation is gated on the feasibility spike". The spike has not been done.
- Its `implementation-plan.md` schedules a Rust/Rune desktop (Phase 3), Notes (Phase 4), an IDE workspace with editor, terminal, Git and diagnostics (Phase 6). This conflicts with the current brief's exclusions (no VS Code replacement, no terminal, no general chat UI). See ADR-002.
- Not verified: PR #82 review comments and check results (the fetch service rate-limited GitHub).
- After the merge, dependency PRs #73 to #81 landed, including **TypeScript 5.9.3 to 7.0.2**, a major version. CI on `main` turned out to be failing (audit step since #82, then a lockfile mismatch and a broken container workflow); [#83](https://github.com/D-engahmed/ancient/pull/83) fixes it.
- Branches not merged into `main`, with a non-empty diff: `product/coding-agent-vscode` (17 files, +439), `production-hardening/durable-executions` (22 files, +538), `production-ready/v3.1-packaging` (8 files, +73), plus other older branches. I did not check whether their content arrived through squash merges.

## 5. Build, CI and tests

- CI (`.github/workflows/ci.yml`): install, generate, migrate, typecheck, `bun test`, build server/CLI/VS Code, pack dry-run, `bun audit`. Also `deploy.yml`, `docker.yml`, `release.yml`, `security.yml`.
- **Sandbox test run:** 427 pass, 5 fail, 7 skip, 4 errors (439 tests, 46 files). An earlier run gave 422 / 6 / 7 / 5 errors, so results vary between runs here.
- Errors include a missing generated Prisma client. The engine download was blocked in this sandbox. One failing test concerns resolving a public URL, probably the sandbox network **[inference]**.
- **Typecheck and builds are not verified.** `typecheck` failed only for lack of the generated client; that says nothing either way about the code.
- Dependencies were installed in the sandbox copy before your audit-only instruction arrived; none since. Your machine and repository were not touched.
- No end-to-end run: no database or provider was available.
- TODO markers were not inventoried systematically.
