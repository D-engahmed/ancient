# ANCIENT V4 — OpenCode Runtime Integration

**Status:** Direction selected; implementation is gated on the feasibility spike.
**Decision:** Plan A — OpenCode Runtime + ANCIENT Orchestration.
**Decision date:** 2026-12-25.
**Target:** A native Windows-first ANCIENT Desktop with an IDE workspace, integrated chat, local notes, provider account management, and ANCIENT multi-agent orchestration.

## 1. Purpose

ANCIENT already has a substantial TypeScript/Bun platform. V4 must preserve that work and add a first-class native desktop experience. The selected direction uses OpenCode for model/provider/session/tool execution and ANCIENT for multi-agent coordination.

This is not a greenfield rewrite. Existing CLI, VS Code integration, Hono API, PostgreSQL persistence, execution contracts, and provider-related code remain until a measured migration proves that a component is redundant and safe to retire.

## 2. Selected architecture

~~~mermaid
flowchart TB
    UI["ANCIENT Desktop — Rust / Rune"]
    GW["ANCIENT Experience Gateway — existing Hono boundary + typed adapter"]
    ORCH["ANCIENT Orchestrator — teams, roles, task graph, protocols"]
    ADAPTER["OpenCode Runtime Adapter"]
    OC["OpenCode Server — local sidecar"]
    AUTH["Provider auth + multiple credentials"]
    MODEL["Model catalog + model request transport"]
    SESSION["Sessions + message history + streaming"]
    TOOLS["Tool execution + permissions + MCP"]
    DB[("ANCIENT PostgreSQL — orchestration / durable execution state")]
    NOTES[("Local notes — Markdown content + SQLite index")]

    UI --> GW
    GW --> ORCH
    GW --> ADAPTER
    ADAPTER --> OC
    OC --> AUTH
    OC --> MODEL
    OC --> SESSION
    OC --> TOOLS
    ORCH --> DB
    GW --> NOTES
    OC -->|events and results| ADAPTER
    ADAPTER -->|normalized execution events| GW
    GW -->|one UI-facing stream| UI
~~~

The diagram is the target, not an assertion that integration already exists. Process placement, local authentication, and persistence wiring must be proven in Phase 1.

### Runtime ownership

| Concern | Canonical owner in V4 | Rule |
|---|---|---|
| Native app shell, layout, tabs, panels, editor chrome | ANCIENT Desktop (Rust/Rune) | Presentation state only; no provider secrets or model orchestration |
| Provider login, OAuth, credential storage, provider catalog | OpenCode Runtime | Do not duplicate OAuth flows or store the same secret in ANCIENT |
| Model invocation, streaming, provider-specific request formatting | OpenCode Runtime | No second model-call implementation for the new Desktop path |
| Conversation/session history and model tool-cycle | OpenCode Runtime | ANCIENT stores references and orchestration state, not a second transcript authority |
| Tool execution, filesystem/shell permissions, approvals | OpenCode Runtime | One executor per action; never execute the same tool through both systems |
| Team templates, roles, task DAG, coordinator, arena/team protocols | ANCIENT | Coordinates work; does not directly invoke providers or execute OpenCode tools |
| Multi-agent progress, assignment, aggregation, cancellation policy | ANCIENT | Correlates OpenCode child sessions to ANCIENT tasks |
| Durable orchestration lifecycle and audit events | ANCIENT PostgreSQL | OpenCode events are normalized and persisted where required |
| Workspace notes | ANCIENT Desktop local storage | Markdown is canonical content; SQLite is an index/metadata store |

### Multi-agent mapping

- One ordinary chat is backed by one OpenCode session.
- An ANCIENT task worker is backed by an OpenCode session configured for that worker's role and permitted capabilities.
- Where the OpenCode API supports it, worker sessions are child sessions using the supported parent-session relationship.
- ANCIENT owns assignment, dependencies, protocol selection, task state, inter-agent coordination, and final synthesis.
- OpenCode owns the actual provider request, assistant/tool loop, tool execution, permission decisions, and session transcript.
- ANCIENT must not fabricate progress from local UI state. Timeline items originate from OpenCode or ANCIENT's own durable orchestration events and are correlated by stable IDs.
- The integration spike must establish whether all current ANCIENT protocols can be represented without bypassing OpenCode's session and permission model. Unsupported protocols stay disabled rather than silently falling back to a second executor.

## 3. Desktop experience

The chosen visual direction remains **VS Code + JetBrains**, adaptive/resizable layout, and a restrained professional dark theme.

Primary workspace regions:

- Activity/navigation rail.
- Project explorer and search sidebar.
- Central editor with tabs and split groups.
- AI chat and agent-session sidebar.
- Bottom panel for terminal, problems, output, tests, Git, and execution events.
- Status bar and a command/search palette.

The layout must support panel resize, collapse, repositioning, persisted workspace layouts, keyboard navigation, and narrow-window behavior. Avoid decorative AI gradients, oversized chat cards, or novelty animations.

Design tokens retained from the earlier brief:

| Token | Value |
|---|---|
| App background | #15171B |
| Panel | #1B1E23 |
| Elevated surface | #22262C |
| Border | #30353D |
| Primary text | #E5E7EB |
| Secondary text | #9CA3AF |
| Accent | #7C9BC5 |
| Success | #65A887 |
| Warning | #D4A65F |

Use Inter for UI text, JetBrains Mono or the chosen licensed code font for code, and Lucide-compatible icons. The final token mapping must be checked against selected Rune primitives rather than layering a second design system.

### Chat and execution visibility

The chat UI should expose operationally useful actions: model/provider selection, session identity, tool calls and results, changed files, diffs, approvals, retries, fallback decisions, and execution status. Do not render or claim access to private model chain-of-thought. A concise user-facing progress summary is acceptable; hidden reasoning is not a product feature.

### Notes

The initial Notes implementation is local-first:

- Markdown files are the canonical note content.
- Notes may be global or scoped to a workspace/project and may link to a chat session or execution.
- SQLite stores metadata, indexing, tags, and relationships; it is not a second canonical copy of note content.
- Notes stay in the app data directory by default, not silently inside a customer's Git repository.
- Explicit export/import is supported. Cloud sync and collaborative editing are out of V4's first release scope unless separately approved.

## 4. Rust and performance: precise claims

Rust is selected for the native desktop shell and local interaction layer. It can reduce framework overhead and gives control over process and memory behavior. It does **not** automatically reduce remote GPT/Claude inference time or remote GPU consumption.

- Remote model inference occurs at the provider. The provider's model, queue, region, context, and plan determine most inference latency.
- Local-model GPU/VRAM use is determined by the selected model, quantization, context, runtime, and concurrency — not by whether the desktop shell is written in Rust.
- Rust's benefits must be demonstrated with measurements: app startup, idle/active RSS or Private Working Set, CPU while streaming, UI frame latency, time-to-first-token, and end-to-end task latency.
- Concurrency must be bounded. Parallel agents can multiply API quota consumption, context cost, CPU, memory, and local GPU load. Sequential execution is the safe default until a benchmark justifies parallelism.

## 5. Provider/account constraints

OpenCode is the source of truth for provider authentication and credentials in Plan A.

- Use supported OpenCode integration flows for API keys and OAuth. Do not implement provider-specific OAuth a second time in ANCIENT.
- Multiple saved credentials for one integration may be listed, labeled, and manually activated where the provider's integration supports it.
- The account UI receives only redacted summaries: provider, label/email where available, auth method, status, active flag, and non-secret metadata.
- Credential values, access tokens, refresh tokens, authorization codes, and client secrets must not enter ANCIENT logs, analytics, PostgreSQL, UI state, crash reports, or PR fixtures.
- The OpenCode credential API is a privileged local-runtime boundary. A response that includes secret values must be consumed only by the trusted adapter and redacted before it crosses into ANCIENT's public/UI contracts.
- No automatic account rotation to bypass provider rate limits, daily caps, or plan allowance. Display the provider's reported state and let the user choose a supported alternative within provider terms.
- A Gmail address by itself does not grant free GPT or Claude inference. Subscription authentication is available only when the user has the relevant eligible provider plan and uses the provider's supported OpenCode login method.
- Free model availability and limits are dynamic. The UI must reflect the runtime's current catalog and provider response; never hardcode a free-model promise.

Detailed policy: [Provider and Account Policy](./provider-account-policy.md).

## 6. Security and isolation invariants

1. The new Desktop path has one tool-execution authority: OpenCode Runtime.
2. OpenCode permission checks and approval prompts must remain enabled. Never silently auto-approve shell, filesystem writes, browser actions, or destructive operations.
3. Workspace roots are canonicalized and enforced at the runtime boundary; a UI-only path restriction is insufficient.
4. The local OpenCode server binds to loopback unless an explicitly reviewed remote deployment design requires otherwise.
5. The adapter authenticates to the local OpenCode server using a secret channel. It does not pass that secret to the UI.
6. Credentials are kept in OpenCode's supported local credential store; ANCIENT stores only redacted account metadata and opaque references where needed.
7. Logs and event payloads are redacted before persistence. Tokens, auth codes, raw credential payloads, and sensitive headers are forbidden.
8. Destructive actions require explicit confirmation. Tool approval decisions are made server-side, not inferred from UI state.
9. The initial desktop target is a single-user local installation. Multi-user/remote hosting requires a separate credential-isolation ADR and must not share one OpenCode credential store between users.

## 7. Existing ANCIENT code preservation

The V4 project must not delete or replace these subsystems during the first integration:

- Existing CLI and VS Code clients.
- Existing Hono server and public API surface.
- Existing PostgreSQL schema, durable execution store, and execution contracts.
- Existing team/role/protocol definitions and orchestration code.
- Existing provider connections and model router for legacy clients.

For the new Desktop path, the OpenCode Runtime adapter becomes the model/session/tool authority. Existing ANCIENT provider and capability code remains for compatibility until a separate parity review and deprecation plan proves it can be retired. Do not maintain two active provider/credential authorities for the same V4 operation.

## 8. Upstream reference snapshot

This plan was researched against:

- OpenCode repository: anomalyco/opencode
- Upstream branch: dev
- Audited commit: 990ce89a6a615c017e76714a9612e4e5ae9bcf53
- Commit date: 2026-12-25 13:29:24 UTC
- Native desktop location: packages/desktop
- Rust desktop app location: packages/desktop/apps/desktop
- Separate Rune repository: anomalyco/rune
- Rune revision pinned by the audited OpenCode workspace: 591bc516d500b169855c176a50eab40f38c11dec

The audited packages/desktop subtree contains approximately 5,132 files / 103 MB of source at that commit. It is a real product workspace, not a small embeddable widget. It includes multiple feature crates, platform code, plugins, and application code.

The implementation plan therefore requires a feasibility spike before deciding whether to:
1. vendor/fork the upstream desktop workspace into ANCIENT and make targeted changes; or
2. build a thinner ANCIENT Rune shell using only the stable embeddable OpenCode crates and supported server API.

Do not add the full 103 MB subtree or start a parallel Tauri/Electron app before this comparison. We should not invent an unofficial desktop replacement API.

See [Upstream and Licensing Notes](./upstream-and-license.md).

## 9. Decision gate

No production feature work starts until Phase 1 proves all of the following on the supported Windows target:

- OpenCode server can be launched and stopped as a supervised local sidecar.
- ANCIENT can authenticate to it without exposing its secret to the UI.
- A user can connect an eligible ChatGPT account, a supported Claude Agent account, and an OpenCode account for current free-model access where available.
- Multiple credentials can be saved, listed as redacted summaries, and manually activated through the supported integration flow.
- A session can be created, resumed, streamed, and cancelled through a version-pinned API contract.
- A child session can be correlated to an ANCIENT task without invoking a second tool executor.
- A tool requiring approval stays blocked until an explicit approval is received.
- The desktop build can be iterated on the user's actual hardware/disk constraints, or a CI build path is established.
- Existing ANCIENT CLI/server/VS Code behavior remains unchanged.

If any gate fails, revise the architecture and record a new ADR before proceeding.
