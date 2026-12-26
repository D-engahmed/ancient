# ANCIENT V4 — Plan A Implementation Plan

**Status:** Proposed delivery sequence; Phase 0 audit is complete, Phase 1 is the next engineering gate.
**Architecture:** OpenCode Runtime + ANCIENT Orchestration.
**Rule:** Small, reviewable PRs. No broad rewrite and no deletion of existing clients.

## 1. Delivery principles

1. Prove the integration boundary before building polished UI.
2. Keep OpenCode Runtime and ANCIENT Orchestrator as separate authorities with explicit contracts.
3. Do not duplicate authentication, model transport, chat-session history, tool execution, or permission decisions.
4. Preserve current ANCIENT CLI, VS Code, Hono API, and PostgreSQL behavior until replacement parity is demonstrated.
5. Make every phase produce a runnable artifact, an observable result, and a rollback path.
6. Measure performance on the actual supported machine; do not infer performance from language choice.
7. Keep provider limits and free-model availability dynamic and honest.

## 2. Phase 0 — Preservation and repository audit

**Status: Complete as a read-only initial audit; this plan is the first persisted V4 record.**

Verified from main at 17b3f9fd22d623d7ba593ee08646bc2c7149efe6:

- ANCIENT is a Bun/TypeScript monorepo with 3.1.0 metadata and 525 repository paths in the audited tree.
- The root workspace includes packages for agent orchestration, CLI, server, contracts, execution, strategies, capabilities, infrastructure, reliability, database, and benchmarking.
- The current server is Hono; persistence uses PostgreSQL through Prisma.
- Existing provider infrastructure includes a provider registry, BYOK connections, connection encryption, free/local routing, fallback selection, cooldown tracking, and learned quota fields.
- Existing docs already describe CLI V2 phases, the model/provider harness, performance/cost, security, and production gates.
- The repository currently has open Dependabot PRs. This V4 documentation branch must not modify or close them.
- Existing docs include known gaps that must be revalidated against source before relying on them as current behavior. In particular, the historical CLI V2 Phase 5 note describes an approval placeholder and in-memory execution state; do not assume that is safe or still current without source-level verification.
- No ANCIENT build, test, typecheck, or runtime smoke test was run as part of this remote documentation audit.

Preservation rules:

- Do not rewrite the root README or current release line as part of V4 planning.
- Do not overwrite existing architecture documents. Add V4 documents and link them from the architecture index.
- Do not migrate, delete, or re-encrypt existing provider credentials in the planning phase.
- Keep the existing main branch and released installation intact.

## 3. Phase 1 — Runtime integration spike

**Priority: immediate next step. No production UI feature work before its exit gate.**

### 1.1 Pin and inspect upstream

- Use the audited OpenCode commit as the initial reproducibility point: 990ce89a6a615c017e76714a9612e4e5ae9bcf53.
- Recheck the upstream commit and relevant APIs immediately before implementation; dev is a moving branch.
- Record exact OpenCode and Rune revisions in the spike report and lockfiles.
- Compare the two desktop strategies: full packages/desktop fork/vendor vs a smaller Rune shell using embeddable crates. Record source size, dependency surface, update burden, and Windows build results.
- Preserve upstream MIT notices and third-party notices in either route.

### 1.2 Prove the OpenCode Server boundary

Build a minimal ANCIENT adapter proof — no production UI — that:

1. Starts an OpenCode server as a supervised local process bound to loopback.
2. Establishes an authenticated connection without forwarding the server secret to the client UI.
3. Lists provider integrations and available models.
4. Starts the provider's supported login flow.
5. Creates a session, sends one prompt, receives the streamed response, retrieves the transcript, and cancels a running request.
6. Captures provider errors, retry hints, and execution events without persisting tokens or sensitive headers.
7. Restarts the server and verifies how session state and event recovery behave.

Prefer the official generated SDK if it is compatible with the pinned runtime. Otherwise generate or implement a narrow typed client from the pinned OpenAPI contract. Do not build a second provider SDK.

### 1.3 Prove the account boundary

On a test machine/account:

- Add one eligible OpenAI/ChatGPT connection using OpenCode's official flow.
- Add one supported Claude Agent connection using the official Claude Code sign-in path and an eligible subscription.
- Add an OpenCode Console account and verify which free models appear in the current catalog.
- Add a second credential for a provider that supports multiple stored credentials.
- List and activate accounts; prove that the UI contract contains only redacted summaries.
- Confirm credential values, access tokens, refresh tokens, authorization codes, and raw credential responses never enter ANCIENT PostgreSQL, logs, telemetry, fixtures, or UI state.
- Verify that the app surfaces limits from actual provider responses. Do not infer that separate emails automatically mean separate allowances.

### 1.4 Prove the orchestration boundary

- Create one ANCIENT task and execute it through one OpenCode session.
- Create a parent/child session relationship if supported by the pinned API.
- Run one read-only tool and one tool that requires approval.
- Verify that the tool only executes once and that the approval is enforced by OpenCode, not by the UI.
- Cancel the worker and confirm ANCIENT task state and OpenCode session state converge.
- Forward OpenCode events through the ANCIENT adapter into the existing durable execution/event contract.
- Verify event ordering, reconnect behavior, and idempotency.

### Phase 1 exit criteria

All of these must be true:

- Supported Windows build and launch succeeds.
- Server supervision, authentication, session streaming, transcript access, and cancellation work.
- Account login, multiple stored credentials, redacted account display, and manual activation work.
- At least one ANCIENT worker maps to an OpenCode session without a duplicate execution path.
- Permission-required tool execution is blocked until an explicit approval.
- Secrets are absent from all ANCIENT persistence and logs.
- Performance/build resource use is recorded.
- A written feasibility report and ADR select the desktop integration strategy.

If a criterion fails, stop and revise the design. Do not work around it by bypassing provider auth, permission checks, or API contracts.

## 4. Phase 2 — Architecture freeze and typed adapter

Deliverables:

- A version-pinned OpenCode Runtime adapter package in the ANCIENT monorepo.
- Typed contracts for runtime health, provider/model catalog, redacted account summary, session reference, message submission, stream events, cancellation, and runtime errors.
- Stable correlation IDs between ANCIENT execution/task/agent IDs and OpenCode session/message IDs.
- An error mapper from OpenCode runtime/provider failures to ANCIENT's existing ErrorEnvelope taxonomy.
- Redaction tests and contract tests against a pinned OpenCode server.
- A process supervisor contract for start, ready, unhealthy, restart, and shutdown.

Do not leak OpenCode-specific types outside the adapter package. Keep provider implementation details inside OpenCode.

## 5. Phase 3 — Native desktop foundation and direct chat

Deliverables:

- A runnable Rust/Rune desktop scaffold using the Phase 1-selected upstream strategy.
- Separate ANCIENT development identity, app data directory, process name, and install location; never overwrite the user's current OpenCode installation.
- Adaptive three-region workspace and bottom panel; persistent sizes and panel visibility.
- Project/workspace switching and a stable status bar.
- Chat backed by OpenCode sessions with model selection, streaming, interruption, history, and reconnect.
- Account center backed by redacted OpenCode credential summaries and supported login/activation flows.
- No AI API key input in the ANCIENT UI unless the selected provider's official integration explicitly requires it.

Acceptance: the user can launch ANCIENT Desktop independently, connect an eligible provider, create a chat, stream an answer, switch a saved account manually, restart the app, and recover the expected session list without using the existing OpenCode installation's data directory.

## 6. Phase 4 — Notes

Deliverables:

- Global and project-scoped Markdown notes.
- Session/task links, tags, search, and recent notes.
- Atomic save and recovery after process interruption.
- SQLite metadata/index; Markdown files remain the source of note content.
- Explicit import/export; no silent sync and no hidden writes into the active project.
- Keyboard shortcuts and a resizable notes panel.

Acceptance: notes survive restart, are searchable, can be attached to a session as context only after user action, and can be exported without depending on a running model provider.

## 7. Phase 5 — ANCIENT orchestration integration

Deliverables:

- Map ANCIENT agent roles and policies to OpenCode agent/session configuration.
- Map task assignments to OpenCode sessions and supported child sessions.
- Preserve ANCIENT task DAG, coordinator, strategy selection, and team/arena protocols where they can be represented safely.
- Map each worker's capability set to OpenCode permissions and tool availability.
- Persist ANCIENT task state and normalized runtime events with stable correlation IDs.
- Propagate cancellation, timeout, retry, and approval outcomes consistently.
- Bounded worker concurrency and explicit per-task model/provider policy.

Acceptance: a multi-agent task can be planned, assigned, streamed, cancelled, and summarized while every model call and tool action is owned by OpenCode Runtime. Unsupported protocol features are disabled with an explicit explanation rather than reimplemented as a second engine.

## 8. Phase 6 — IDE workspace

Deliverables, in dependency order:

1. Workspace explorer and file search.
2. File preview/editor tabs, split views, save state, and diff view.
3. Terminal surfaces using the selected upstream terminal implementation.
4. Git status, diff, stage, commit, and branch visibility.
5. Diagnostics and problems panel.
6. Test/build task integration and output panel.
7. AI sidebar and execution timeline linked to the active file, selection, task, and session.
8. Layout presets, keyboard shortcuts, command palette, and narrow-window mode.

Every file or shell action continues through the one runtime permission boundary. The editor must never assume that UI confirmation itself authorizes a tool operation.

## 9. Phase 7 — Reliability, security, and observability

Required work:

- Event sequencing, reconnect/replay, and idempotent submission.
- Process-supervisor recovery and clear degraded states when OpenCode is unavailable.
- Approval-request lifecycle and explicit user decision.
- Workspace path and symlink escape tests.
- Secret redaction in logs, telemetry, crash reports, and persisted events.
- Provider/model/account provenance and honest cost/usage availability.
- Bounded retries and circuit-breaker behavior; no retry of non-idempotent tools without an explicit recovery design.
- Structured logs and traces across Desktop → ANCIENT Gateway → adapter → OpenCode.
- Privacy controls for session content, notes, and telemetry.

Acceptance: a server restart, provider rate limit, lost stream, rejected permission, or cancelled task produces an explainable state; it must not invent a completion or repeat a side effect.

## 10. Phase 8 — Performance, Windows packaging, and release

Measure on a defined baseline machine:

- Cold and warm app startup.
- Idle and active process memory.
- CPU while idle, typing, scrolling, and streaming.
- UI frame/interaction latency under a multi-agent load.
- Time-to-first-token and end-to-end model latency, reported separately from app startup.
- Local model GPU/VRAM only when a local model is used.
- Build time, peak compiler RAM, and disk footprint.

The upstream fast-build guide documents materially different resource needs for dev-fast and release profiles. Use the fast iteration profile locally; prove a separate CI/release build rather than assuming a full PGO release build fits every developer machine. Recheck the user's current free disk before compiling.

Windows acceptance:

- Supported Windows version verified against the selected pinned upstream commit.
- Independent per-user installation and uninstaller.
- Separate app identity/data directory from OpenCode.
- Start/stop/restart the OpenCode sidecar reliably.
- No hardcoded absolute paths or user secrets in packaged artifacts.
- Installer, upgrade, downgrade, and uninstall smoke checks.
- Code signing and reproducible build artifacts where the release pipeline supports them.

## 11. PR sequence

Each implementation stage gets its own branch and reviewable PR:

| PR | Scope | Merge gate |
|---|---|---|
| Plan PR | This architecture, assumptions, account policy, and implementation sequence | User approves the design |
| Runtime spike PR | Disposable adapter proof and feasibility report | Phase 1 exit criteria |
| Adapter contracts PR | Typed adapter, errors, redaction, correlation IDs | Contract tests pass |
| Desktop foundation PR | Rust/Rune scaffold and separate app identity | Windows dev build launches |
| Chat and accounts PR | Session chat, streaming, official login, account switching | No secret leakage; manual switching works |
| Notes PR | Markdown notes and SQLite index | Persistence/search/export checks |
| Orchestration PR | ANCIENT teams/tasks mapped to OpenCode sessions | One execution authority; approval enforced |
| IDE workspace PRs | Explorer/editor/terminal/Git/diagnostics/panels | Feature-level acceptance |
| Hardening/release PR | Recovery, performance, packaging, security | CI + Windows smoke checks |

No PR should combine a large UI rewrite, provider migration, and execution-engine migration.

## 12. Stop conditions

Stop the phase and return to architecture review when:

- A supported OpenCode API cannot express the required session/tool/permission behavior.
- The integration requires reading or writing provider secrets outside OpenCode's credential boundary.
- The proposed desktop shell cannot be built or maintained within the agreed Windows development constraints.
- ANCIENT orchestration requires a second model/tool executor to preserve a protocol.
- A fallback or account-switching design would evade published provider limits or terms.
- A source/license/notice obligation cannot be met.
- Performance regressions are material and cannot be attributed or bounded.

A failed spike is a useful result. Shipping an insecure duplicate runtime is not an acceptable workaround.
