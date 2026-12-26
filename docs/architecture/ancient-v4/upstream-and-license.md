# ANCIENT V4 — OpenCode Upstream and Licensing Notes

## 1. Audited source snapshot

The initial V4 study used this immutable snapshot so findings can be reproduced:

| Item | Value |
|---|---|
| Repository | https://github.com/anomalyco/opencode |
| Branch inspected | dev |
| Commit | 990ce89a6a615c017e76714a9612e4e5ae9bcf53 |
| Commit date | 2026-12-25 13:29:24 UTC |
| Native desktop workspace | packages/desktop/ |
| Desktop app | packages/desktop/apps/desktop/ |
| Desktop architecture guide | packages/desktop/ARCHITECTURE.md |
| Rune dependency revision in the audited workspace | 591bc516d500b169855c176a50eab40f38c11dec |
| Rune repository | https://github.com/anomalyco/rune |

Do not build from a floating dev branch. Recheck upstream changes and pin a specific commit before each implementation PR.

## 2. What exists upstream

At the audited commit, OpenCode's native desktop workspace is organized into four broad tiers:

1. plugins/ — built-in JavaScript plugins with hot reload for some UI and integration work.
2. features/ — decoupled Rust feature crates.
3. crates/ — shared Rust kernel, UI, runtime, storage, platform, search, and reusable components.
4. apps/ — desktop, web, installer, and sidecar applications.

The desktop app runs against an OpenCode Server endpoint. The app README describes a local server at http://127.0.0.1:4096 by default, with configurable server URL. The desktop source is therefore a client shell plus native feature/runtime components, not a replacement for provider inference.

The current desktop subtree is substantial: approximately 5,132 files and 103 MB of source at the audited commit. It is a product workspace, not a small library. Nearby upstream areas also include a substantial TypeScript core and AI package. Treat the Desktop package as a maintained product workspace, not a small library that can be imported casually.

## 3. Candidate integration strategies

### Option A — Vendor/fork the native desktop workspace

Advantages:
- Starts from a working Rust desktop product with mature panels, session timeline, terminal, file views, settings, and platform integration.
- Keeps the customized app source inside the ANCIENT repository and review flow.
- Makes deep UI changes possible where upstream does not provide a public extension point.

Costs:
- Imports a substantial codebase and its build/toolchain conventions.
- Requires preserving upstream notices and tracking security/bug fixes.
- Creates ongoing merge/rebase work against OpenCode.
- Requires a clear boundary between upstream engine code and ANCIENT-specific features.

### Option B — Build a smaller Rune shell

Advantages:
- Smaller source and dependency footprint.
- Clearer ANCIENT product identity and application state.
- Can use supported OpenCode SDK/server APIs while avoiding a wholesale UI fork.

Costs:
- Rebuilding IDE workspace, tabs, terminal, file handling, dialogs, accessibility, layout, and platform details is significant.
- Embeddable crates such as session-view do not constitute the full interactive desktop shell.
- Public crate contracts may be narrower than internal application APIs.

**Recommendation:** Phase 1 must build and compare both options. Prefer the smallest maintainable path that still allows the VS Code + JetBrains adaptive workspace. Do not choose based on file count alone.

## 4. Build and machine constraints

The upstream fast-build guide documents separate development and release profiles. Its published profile table reports approximate Rust compiler peak RAM of 1.5–3 GB for dev-fast and about 10 GB for the full release profile, with release builds taking substantially longer. These are upstream-reported figures, not a guarantee for this machine or for an ANCIENT fork.

The user's previously reported development machine was Windows 10, 16 GB RAM, and limited free space on the system drive. Recheck its current disk space and Windows compatibility before building. The safe plan is:

- Use upstream's Windows fast-development script for iteration when supported.
- Keep Cargo build artifacts off a nearly full system drive where practical.
- Use CI to produce release/PGO artifacts if local memory or disk is insufficient.
- Do not run a full release profile locally merely to verify a UI change.
- Measure the finished ANCIENT app's memory and CPU; do not inherit upstream performance claims as ANCIENT results.

Reference: https://github.com/anomalyco/opencode/blob/dev/packages/desktop/docs/fast-builds.md

## 5. License and notices

The audited OpenCode root and packages/desktop include MIT license texts. The Rune repository also includes an MIT license. MIT code can generally be incorporated into a proprietary project provided its copyright and license notices are retained, but this document is not legal advice and does not determine the license of every transitive dependency or asset.

Before vendoring or distributing any upstream material:

- Preserve the upstream MIT license and copyright text.
- Preserve and update THIRD_PARTY_NOTICES.md.
- Keep notices for fonts, icons, media, code, and generated assets.
- Audit licenses for every copied package and dependency, not only the top-level repo.
- Record the exact upstream commit and the files/directories imported.
- Do not remove attribution or relicense upstream material as exclusively ANCIENT-authored.
- Have the final distribution/branding strategy reviewed before a public release.

ANCIENT's existing repository describes itself as proprietary. The integration must keep the boundary and notices clear so third-party MIT rights are honored without implying that all ANCIENT code is MIT-licensed.

## 6. Upstream testing and verification policy

The audited upstream Desktop contributor guide states that the Rust desktop workspace does not use conventional automated unit tests and instead emphasizes running the application, fixtures, stories, guardrail scripts, architecture checks, and build checks.

ANCIENT should not blindly adopt that testing policy. Keep ANCIENT's existing TypeScript test/typecheck/CI gates. Add adapter contract tests and ANCIENT orchestration tests around the server boundary. For Rust UI behavior, use build checks, upstream guardrails, fixtures/stories/headless snapshots where available, and explicit Windows manual smoke scenarios.

## 7. References

- OpenCode native Desktop README: https://github.com/anomalyco/opencode/blob/dev/packages/desktop/README.md
- Desktop architecture: https://github.com/anomalyco/opencode/blob/dev/packages/desktop/ARCHITECTURE.md
- Desktop contributor instructions: https://github.com/anomalyco/opencode/blob/dev/packages/desktop/AGENTS.md
- Fast builds: https://github.com/anomalyco/opencode/blob/dev/packages/desktop/docs/fast-builds.md
- Memory/performance invariants: https://github.com/anomalyco/opencode/blob/dev/packages/desktop/docs/memory-and-performance.md
- OpenCode MIT license: https://github.com/anomalyco/opencode/blob/dev/LICENSE
- Desktop MIT license: https://github.com/anomalyco/opencode/blob/dev/packages/desktop/LICENSE
- Rune repository: https://github.com/anomalyco/rune
