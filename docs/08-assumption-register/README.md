# Architecture Assumption Register

## Purpose

Every important architectural belief must be challengeable.

## Record template

~~~md
# ASSUMPTION-XXX

## Statement
What are we assuming?

## Why do we believe it?
Evidence, benchmarks, user requirements, or historical reasons.

## What fails if it is wrong?
Technical and product failure modes.

## Blast radius
What systems are affected?

## Alternatives
At least one realistic alternative.

## Decision
Keep / Change / Delete / Defer.

## Validation
How will this be tested?

## Revisit trigger
What future condition requires reviewing this decision?
~~~

## Initial assumptions to review

  ID      Assumption                                         Initial status
  ------- -------------------------------------------------- ------------------------
  A-001   Multi-agent should be central                      Challenge
  A-002   One execution engine can serve all experiences     Validate
  A-003   State can begin in memory                          Replace for production
  A-004   Tools, skills, MCP, commands are separate layers   Refine
  A-005   Routes can own orchestration                       Reject
  A-006   Arena protocols improve complex tasks              Benchmark
  A-007   Provider abstraction is shared everywhere          Verify
  A-008   Memory is one subsystem                            Decompose
  A-009   One monorepo package boundary is enough            Review
  A-010   More architecture equals more power                Reject

## Assumptions added by the Model & Provider Harness (Layer 19)

  ID      Assumption                                                          Initial status
  ------- -------------------------------------------------------------------- ------------------------
  A-011   Every provider, incl. BYOK/free-tier, fits one plugin contract       Validate
  A-012   Provider-neutral canonical context makes mid-session swap lossless   Benchmark
  A-013   Per-provider circuit breakers are sufficient bulkheads               Challenge

## Assumptions added by the Error & Failure Model (Layer 20)

  ID      Assumption                                                                       Initial status
  ------- --------------------------------------------------------------------------------- ------------------------
  A-014   A single closed ErrorCode taxonomy can cover model, tool, provider, and infra failures without becoming a junk-drawer enum   Challenge
  A-015   idempotent + reversible flags on every capability are sufficient to make retry decisions safely                            Validate
  A-016   Compensation actions can be modeled generically instead of per-capability special cases                                        Refine
  A-017   Bounded retry counts (not time-based backoff alone) are the right circuit-breaker trigger for capabilities                      Benchmark

## Assumptions added by the Platform Program (Provider microkernel → white-label base)

  ID      Assumption                                                                                    Initial status
  ------- ----------------------------------------------------------------------------------------------- ------------------------
  A-021   A provider registry whose plugins produce AI-SDK LanguageModels is the right migration step      Validate
          toward the Layer 19 canonical ModelProviderPlugin contract
  A-022   Each company deploys its own ANCIENT; the platform default key + user BYOK cover all credentials   Keep
  A-023   A versioned public /v1 API is the surface a white-label product (Coding/Design/Cowork) builds on  Validate
  A-024   Experiences are thin adapters translating product actions into one canonical ExperienceRequest    Validate

## Assumptions added by the Cost Ceiling (Phase 5)

  ID      Assumption                                                                                       Initial status
  ------- ------------------------------------------------------------------------------------------------- ------------------------
  A-025   A per-deployment cost ceiling on platform-billed spend (single-deploy company budget)             Validate

## ASSUMPTION-026 — The agent loop replays prior turns as native provider tool messages

## Statement
The strategy loop conditions each new model turn on the previous turns in
the model's own tool protocol: the assistant turn that requested tools is
replayed as an assistant message whose parts include the tool-call parts
(the call IDs it issued), and each executed tool result is replayed as a
tool message whose tool-result part is attributed to that call ID — not
flattened into user/assistant text. The turn history the ModelChat port
receives becomes a discriminated union (user | assistant with toolCalls |
tool with toolCallId), and createAiModelChat maps it onto AI-SDK ModelMessage
shapes.

## Why do we believe it?
- Tool-use instruction tuning (OpenAI/Anthropic/Google) is built around
  call→result attribution as first-class message roles; presenting a
  concatenated text string breaks that grammar and loses which result
  belongs to which call (the model can no longer "retry that exact call").
- The AI SDK already renders tool history natively; the cost is a mapping
  in the adapter, not new surface.
- Phase B is measured via the benchmark loop: tool attribution is the
  largest single deterministic context-quality change we can make without
  touching capabilities.

## What fails if it is wrong?
- A provider that rejects well-formed historical tool sequences (strict
  call-ID bookkeeping) turns every such turn into a provider error.
- Text-only models (rare local/scripted chats) see structured history only
  where their SDK handles it; the strategies' text fallback covers
  non-tool turns unchanged.

## Blast radius
- packages/strategies (TurnMessage union; agent-loop/direct push sites),
  packages/execution (model adapter mapping; context trim remains text-based),
  and strategy/adapter regression coverage.

## Alternatives
- Keep flattened text: rejected — no call attribution, worse retry/abandon
  decisions and tool-output reuse.
- Emit results as text embedding the call ID: rejected — a half-measure
  that still lacks native tool parts.

## Decision
Keep. Structure the history union and map it to SDK tool parts.

## Validation
- Adapter tests prove SDK message shapes and toolCallId attribution.
- Strategy tests prove assistant-with-calls then tool-role results.
- Full repo test suite and per-package typecheck.

## Revisit trigger
- A provider error is traced to historical tool-sequence replay.
- Subagents require cross-subtask tool context and force a revision.

## Decision gates

No major layer should be implemented without: assumption + evidence +
failure mode + blast radius + alternatives + decision + validation.

---

## ASSUMPTION-027 — OpenCode Runtime is the sole provider and tool-execution authority for ANCIENT V4 Desktop

## Statement
The V4 Desktop path uses OpenCode Runtime for provider authentication,
credential storage, model catalog and requests, session/message state,
streaming, tool execution, and permission decisions. ANCIENT retains
ownership of task graphs, team/role configuration, strategy selection,
agent assignment, inter-agent coordination, orchestration state, and
final aggregation. Each ANCIENT worker maps to an OpenCode session
(and to a supported child session when available). ANCIENT does not
invoke a second model or tool executor for that same V4 operation.

## Why do we believe it?
- The user selected Plan A on 2026-12-25.
- OpenCode's current native desktop is Rust/Rune and already uses a
  local OpenCode Server boundary.
- OpenCode provides supported provider login, stored credentials,
  credential activation, model catalog, session, message, and
  permission surfaces.
- ANCIENT already has orchestration, task, role, and execution
  coordination packages that can sit above a model/session runtime.
- Two active authorities for credentials, sessions, or tool execution
  would create conflicting state, duplicate side effects, and unclear
  permission enforcement.

## What fails if it is wrong?
- An OpenCode API or policy boundary may not expose required multi-agent
  controls, approval lifecycle, or event replay.
- Existing ANCIENT protocols may rely on execution semantics that cannot
  be represented by OpenCode sessions.
- Running OpenCode as a sidecar may add unacceptable memory, startup,
  packaging, or disk cost on supported Windows hardware.
- OpenCode credentials may be global to a runtime instance and need
  stronger isolation if the product becomes multi-user.
- A provider integration may not support the subscription or free-tier
  entitlement expected by the user.

## Blast radius
- packages/server and its Hono gateway;
- packages/agent, packages/execution, packages/strategies,
  packages/capabilities, packages/infrastructure, and database;
- the new OpenCode Runtime adapter and Rust/Rune desktop workspace;
- provider login/account UI, notes storage, Windows packaging,
  telemetry, and security controls.

## Alternatives
- Keep the ANCIENT provider and tool runtime as the sole authority:
  preserves current integration but does not meet the selected Plan A
  goal of using OpenCode's provider login and runtime.
- Duplicate provider login and model/tool execution in both systems:
  rejected — two credential stores and two executors are unsafe and
  operationally ambiguous.
- Rewrite ANCIENT's complete agent platform in Rust:
  deferred — high migration cost; no evidence that it improves remote
  inference or total system resource use.
- Build a separate Electron/Tauri application and reimplement all
  desktop surfaces:
  rejected as the default — compare against the upstream Rust/Rune
  desktop first.

## Decision
Defer implementation pending the Phase 1 feasibility spike. Keep Plan A
as the selected target direction, not as a claim that integration has
already been proven. Prefer the smallest maintainable integration of
OpenCode's native Rust desktop and server APIs. Preserve existing ANCIENT
clients and runtime until migration parity is validated.

## Validation
- Start, supervise, authenticate to, and shut down the pinned local
  OpenCode Server on the target Windows version.
- Connect eligible provider accounts and show only redacted account
  summaries; prove no credential values enter ANCIENT persistence/logs.
- Create/resume/stream/cancel sessions through a version-pinned API.
- Map an ANCIENT task worker to an OpenCode parent/child session.
- Prove that a permission-required tool cannot execute before explicit
  approval and is executed only once.
- Verify event correlation, reconnect, and cancellation semantics.
- Compare upstream desktop-vendoring and thin Rune-shell build costs.
- Measure startup, memory, CPU, build RAM, and disk footprint on target
  hardware and CI.
- Run existing ANCIENT test, typecheck, build, and client smoke gates.

## Revisit trigger
- Phase 1 finds OpenCode cannot enforce required tool permission,
  session, provider-login, or account-isolation contracts.
- Multi-user hosting becomes a release requirement.
- ANCIENT protocols require a second execution engine.
- Upstream Rune/Desktop compatibility, licensing, or Windows support
  changes materially.
