# ANCIENT V4: Competitive Capability Matrix

Date: 2026-12-28. OpenCode at `990ce89a6` (`dev`, 2026-12-25), read from source and docs, **not run**. Continue at `5522c6f44`. ANCIENT at `9c59a0a`.

## 1. OpenCode inventory

| Area | What it has | Note |
|---|---|---|
| Agent execution, providers, tool calling | Yes; many providers, Console, Claude Agent via Claude Code SDK | Core of the product |
| Terminal, files | Shell and file tools; TUI and desktop | |
| Project context | Instruction files, references, skills | I did not confirm any LSP support in V2 core |
| Sessions | Create, prompt, fork, revert, diff, wait, export (some experimental) | `packages/protocol/src/groups/session.ts` |
| Multi-agent | Agents and subagents | |
| Skills, plugins | Commands, skills, MCP, plugin hooks | `build/plugins` docs |
| Git | VCS API, worktrees, snapshots (needs git, best effort) | |
| Permissions | allow / ask / deny; explicit deny is final; plugins can evaluate and can fail a tool before it runs | `permissions.mdx`, `plugins/server.mdx` |
| Workflow automation | Automation endpoints (experimental), commands | |
| UI extensibility | GUI plugin API (experimental, contract 1.22) | |
| Observability | Event stream, session history and export | Not an engineering audit trail |

## 2. Capability decisions

| Capability | OpenCode already supports it? | ANCIENT needs it? | ANCIENT's unique value | Decision |
|---|---|---|---|---|
| Agent execution | Yes | Yes, to call it | None | **REUSE**. Freeze ANCIENT's engine |
| Project knowledge | Partly: instructions, search, skills | A little | Unproven | **DEFER**. A plain `DECISIONS.md` in context first |
| Architecture decisions | Only as files the agent reads | A little | Linking a task to a decision | **DEFER**. Use ADR files |
| Workflow orchestration | Partly; community plugins add gated phases | One linear flow only | State the agent cannot rewrite, to the extent ADR-005 allows | **BUILD** (minimal) |
| PR review lifecycle | Git tooling; no review governance found | Barely | Evidence attached to the PR | **REUSE** GitHub, **EXTEND** with a report and a check |
| Verification gates | Can run commands; no requirement-bound verdict found | **Yes, the point** | Base-pinned checks, clean checkout, tamper detection | **BUILD** |
| Cross-task continuity | Sessions persist | Later | Records across tasks, not transcripts | **EXTEND** (files per task) |
| Engineering audit trail | Session history | Yes | Requirement to evidence to decision, per commit | **BUILD** (small) |
| UI and workspace | TUI, desktop, web, GUI plugins | No | None today | **DEFER** |

## 3. OpenCode vs Continue vs ANCIENT

| | OpenCode | Continue | ANCIENT today |
|---|---|---|---|
| Status | Very active | **No longer maintained; repository read-only** ([README](https://github.com/continuedev/continue)) | One developer |
| Form | Server with TUI, desktop, SDK | Core plus GUI plus VS Code, IntelliJ, CLI | Hono server, Ink CLI, small extension |
| UI to backend | HTTP API, events | Typed message protocol, `core/protocol/` | HTTP and SSE |
| Model interaction vs execution | Server side | `core` owns it; GUI drives turns through Redux thunks | Several paths (audit, duplication) |
| Tool policy | allow / ask / deny | Per-tool and per-call policy | allow / deny / consent (see #84) |
| Verification of outcomes | Not found | Not found in the areas I read | None |

## 4. Continue study

A sample of six commits and the protocol layer, not its full PR history; PR discussions were not read.

| Commit | Change | Lesson for ANCIENT |
|---|---|---|
| `79d9148322` (2024-11) | Chat handling moved from a hook to Redux thunks, 17 files | A UI that owns the agent loop must be restructured as the loop grows. Keep the loop out of your UI |
| `e844b98a67` (2024-12) | New `config-yaml` package, about 4,200 lines | A config format change is a long migration; later commits kept fixing fallout |
| `9258d3de64` (2025-08) | Dynamic tool permissions | Static allow lists were not enough; policy depends on the arguments |
| `c00bbd78b1` (2025-09) | Terminal security moved to `packages/terminal-security` | Command safety deserves its own tested unit |
| `4903f3ab94` (2025-10) | Per-call policy evaluation, file access policies | Path-aware checks were added late |
| `ce63eae384` (2026-02) | Rule tools off by default | Defaults drift toward less agent authority |

- **Cost of surfaces:** `core/protocol/passThrough.ts` has a list that must be kept in step with the IntelliJ host by hand. Every extra host is a permanent tax.
- **Strategic:** Continue had a team, wide adoption and several IDE surfaces, and is no longer maintained. A search result headline says Cursor acquired it; I did not verify the terms. Either way, a general assistant UI is not where a solo developer wins.

## 5. Closest competitors to the proposed gate

| Project | What it does | Gap seen |
|---|---|---|
| [opencode-sdd-integrity](https://github.com/Nemryz/opencode-sdd-integrity) (MIT) | Phase gates, guard plugins, snapshots, acceptance-criteria convergence | Approval is confirmed through a tool argument. Check who can set it before relying on it (not executed here) |
| [goopspec](https://github.com/hffmnnj/goopspec) | Spec-driven phases with checkpoints and verification | Known from search only; not evaluated |
| Other OpenCode spec-driven kits | Similar | Not evaluated |

**Consequence:** "spec-driven workflow for OpenCode" is taken. **Try sdd-integrity for one evening before writing code.** If it, with branch protection, meets your need, contribute to it instead of building V4.
