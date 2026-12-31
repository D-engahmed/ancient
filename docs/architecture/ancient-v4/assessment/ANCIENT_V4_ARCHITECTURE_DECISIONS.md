# ANCIENT V4: Proposed Architecture Decisions

Date: 2026-12-28. **All are proposals. None is accepted until you say so.**

## ADR-001: OpenCode is the execution runtime
- **Decision:** ANCIENT calls OpenCode; it runs no model or tool loop for V4.
- **Rejected:** extending ANCIENT's engine (duplicates a far larger project; current defect F1); forking OpenCode (permanent merge burden); supporting several runtimes now (abstraction with one user).
- **Trade-off:** you depend on a fast-moving API. Pin the version and keep one adapter.
- **Revisit if:** the spike cannot drive a session headlessly or read its result.

## ADR-002: No desktop or IDE in V4
- **Decision:** supersede phases 3, 4, 6 and the desktop parts of the plan merged in PR #82. MVP is CLI plus GitHub.
- **Rejected:** Rust/Rune shell (large upstream surface, no user evidence); forking OpenCode's desktop; a VS Code-like UI.
- **Trade-off:** less impressive to demo. You give up the vision in your earlier brief, at least for now.
- **Revisit if:** the Phase 4 entry condition is met.

## ADR-003: The product is verification, not orchestration
- **Decision:** one task, one agent, one linear flow.
- **Rejected:** teams, arena and protocols (unwired or untested, no evidence of benefit); codebase intelligence first (no measure of correctness); spec-driven phase framework (already exists as plugins).
- **Trade-off:** narrower story; easy for others to copy.

## ADR-004: Standalone local package with file storage
- **Decision:** new package; JSON and JSONL under `~/.ancient/`; no server, Postgres or Clerk.
- **Rejected:** extending the Hono server (needs database and auth for a local tool, and carries its access-control surface); SQLite or Postgres (nothing to query yet).
- **Trade-off:** no cross-task queries; files are editable by anyone running as you.
- **Revisit if:** several users or real query needs.

## ADR-005: Merge authority lives outside the agent
- **Decision:** GitHub branch protection or rulesets hold approval. The agent uses a separate, low-privilege identity and cannot reach the owner's credentials. Required checks are locked to a source the agent cannot post as (see Target Architecture, section 2). Local records are evidence, not a security control.
- **Rejected:** an `approve` tool or plugin command (the model can call it); a local confirmation prompt as the only gate (bypassable by a same-user shell); building an identity system.
- **Trade-off:** requires GitHub and, for private repositories, a paid plan. Offline use has no enforced gate and must say so.

## ADR-006: Checks come from the base commit and run on a clean checkout
- **Decision:** the change cannot redefine what judges it. Edits to tests or check configuration are flagged for a human.
- **Rejected:** running the agent's worktree as is (untracked files and local config can fake a pass); letting the agent write its own acceptance checks without human acceptance.
- **Trade-off:** tasks that legitimately change tests need acknowledgement; new tests cannot be in the base and are reviewed as part of the diff.

## ADR-007: Contain the existing server instead of rewriting it
- **Decision:** fix access control (#84) and F1; otherwise freeze. Decide removal of duplicates only after V4 passes Phase 1.
- **Rejected:** a cleanup refactor now (no user value, spends the whole budget); ignoring it (live security risk).
- **Trade-off:** duplication remains for a while.

## Decisions that need you
1. Accept "you first" as the only target for V4.
2. Merge and deploy #83 and #84.
3. Accept superseding the desktop plan (ADR-002).
4. Accept the go/no-go threshold in Phase 0, **before** seeing results.
5. Bot account or token for the agent, and whether your GitHub plan protects your private repositories.
6. Whether anyone else uses the CLI, VS Code extension or `/agent`; this decides what can be removed.
7. Which models you are permitted to use for the experiment.
