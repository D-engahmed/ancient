# ANCIENT V4: Product Assessment

Date: 2026-12-28. Companion documents: repository audit, capability matrix, target architecture, roadmap, decisions.

## 1. Verdict

**GO WITH CONDITIONS** for a small verification gate on top of OpenCode.
**NO-GO** for the merged Plan A scope (Rust/Rune desktop, IDE workspace, notes, account center).

Conditions, all four:
1. The access-control fix (#84) is deployed, or the server stays unreachable by anyone else.
2. The Phase 0 experiment shows the gate catches real failures that OpenCode plus your normal CI lets through. If it does not, **stop**.
3. The desktop and IDE phases of the merged plan are formally superseded (ADR-002).
4. V4 has one primary user: you.

## 2. Your three answers, challenged

| You said | Problem | What I recommend |
|---|---|---|
| V4 is for "both" | These are different products. You tolerate a CLI, manual setup and breakage. A paying customer needs isolation, onboarding, support, billing and a security story. Building for both at 4 to 8 h/week serves neither. | **You first.** A paying customer is a later decision with an entry test. |
| Hours "unspecified" | A plan without capacity is a wish list. | Plan for 4 h. Treat 8 h as upside. |
| V4 closes the gap in "production code with AI" and makes codebases "easy for AI engineers" | Two products, two users (you, "AI engineers"), both crowded, neither measurable as written. | Pick **production code**, defined as *a change with evidence that it does what was asked*. Defer codebase understanding. |

Why not codebase understanding first: tools already target it (DeepWiki-Open, repowise, OpenDeepWiki; known to me from search results only, not evaluated), OpenCode already reads project instructions and searches code, and I have no measure that would tell you whether a generated explanation is correct.

## 3. Q1: who is V4 for?

**Primary target: you, building your own repositories with OpenCode.**

- **Why:** the only user you can observe daily at no cost. There is no evidence of any other user.
- **Necessary:** a task with acceptance checks; an isolated run; independent verification; a per-criterion evidence report; a human decision before merge.
- **Postponed:** multi-user, hosted service, billing, desktop UI, multi-agent teams, codebase knowledge base.
- **Evidence to change the target** (proposed thresholds, yours to set): 3 other developers run it on their own repositories for 4 weeks, 2 keep using it unprompted, 1 names a price they would pay.
- **What makes it worth continuing:** it stops you merging broken or faked "done" work often enough to repay the time spent writing checks. If it does not, it is not worth continuing, however good the architecture looks.

**Before any paying user:** the S findings, tenant isolation, and provider terms. Anthropic's published terms do not allow third-party products to offer claude.ai login or route requests through users' Free/Pro/Max credentials, apart from users signing in to the unmodified Claude Code binary ([source](https://code.claude.com/docs/en/legal-and-compliance)). The merged V4 README expects users to connect "a supported Claude Agent account". Check that path against current terms before selling it. I am not a lawyer.

## 4. The thesis

Current: *"ANCIENT turns coding-agent execution into a controlled, persistent, reviewable software-engineering process. OpenCode is its execution runtime, not its competitor."*

What is wrong with it:
- "Controlled, persistent, reviewable process" describes features, not a problem.
- OpenCode already has persistence (sessions), control (permissions) and review aids (diffs, revert). Community plugins already add gated spec-driven workflows.
- Nothing in it can be measured, so nothing can falsify it.

**Proposed:** *ANCIENT does not trust an agent's "done". It checks a change against criteria fixed before the work started, on a clean checkout, and hands a human the evidence.*

| Item | Definition |
|---|---|
| Problem | Agents report success that is partial, untested, or obtained by weakening the tests |
| Solution | Criteria first, execution by OpenCode, verification outside the agent's working copy, human decision |
| Core capability | Per-criterion evidence bound to a commit |
| Central responsibility | Deciding whether a change is *proven*. Not producing it |
| Why not OpenCode alone | OpenCode's permissions control what the agent may do, not whether the result meets the requirement |
| Measurable proof | Defects caught that the baseline accepts, at acceptable extra human time |

**The strongest argument against building it:** GitHub branch protection with required CI checks and reviews already gives independent verification, human approval and a merge gate, free on public repositories ([GitHub docs](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches); private repositories need a paid plan). The check is only independent if its source is locked and the agent cannot reach your credentials (Target Architecture, section 2). What it does not give by itself:
- a link from each requirement to a check and its result;
- detection that the change skipped, deleted or weakened its own tests;
- protection from the change editing the workflow that judges it: for `pull_request` events GitHub runs the workflow from the PR's merge commit ([docs](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target)). Code-owner review on `.github/` narrows this gap;
- a local loop that feeds failures back to the agent before you look.

That is a thin wedge. It may be 500 lines and a GitHub Action, not a platform. **That is a good outcome, not a disappointing one.**

## 5. Assumptions under pressure

| Assumption | Status |
|---|---|
| ANCIENT needs its own orchestrator for teams and protocols | **Unsupported.** `teams` and `arena` are unwired, `packages/agent` has no tests, and I have no measurement showing several agents beat one here |
| A desktop app makes it a product | **Unsupported.** It competes with OpenCode's desktop, which has far more development behind it |
| Rust will make it faster or cheaper | Mostly false for this cost: remote inference dominates, as the merged README itself says |
| The existing platform is a head start | Partly. Contracts, tool pipeline and benchmark harness help. Auth, chat, providers and multi-agent code are carrying cost and risk |
| Free models and several accounts solve the budget | No. Do not design around evading provider limits. Free-tier OpenCode models are for use from within OpenCode ([docs](https://github.com/anomalyco/opencode/blob/dev/services/site/src/docs/content/console/api/inference.mdx)) |
| You will write acceptance checks before each task | **The biggest untested risk.** If writing them costs more than reviewing the diff, you will stop using it |
| Passing checks means correct code | False. It means the checks passed. Weak checks give confident wrong answers |
| Human approval on your own machine is enforceable | **False** if the agent runs as your OS user with a shell. See ADR-005 |

## 6. Excluded, and what would change that

| Excluded | Reconsider only if |
|---|---|
| Own agent runtime | OpenCode cannot report or block something the gate needs, shown by a failing spike, and upstream declines it |
| Own model/provider integrations | A required model is unavailable through OpenCode |
| General chat UI, terminal | Users abandon the tool because of switching to OpenCode, observed in at least 3 users |
| VS Code replacement, IDE | No evidence I can currently imagine at this capacity |
| Plugin marketplace | Third parties are already writing extensions |
| Multi-user SaaS | A paying team signs up for a trial and local use blocks them |
| Distributed infrastructure, multiple databases | Measured load or query needs that files cannot meet |
| Autonomous merge | A long record (for example 200 gated changes) with no escaped defect, for a low-risk class only |
| Competitor feature copies | A named user problem that the feature solves |

## 7. Success criteria

Baseline: the same tasks with **OpenCode plus your existing tests/CI**, not OpenCode with nothing. Each task also has **holdout tests** that neither the agent nor the gate sees; they are the ground truth.

| Measure | How | Proposed target |
|---|---|---|
| Requirement traceability | Criteria with an executed check / all criteria | 100% of gated tasks |
| False positive verification | Gate says pass, holdout fails | Lower than baseline; report the raw count |
| Incomplete-work detection | Seeded partial or test-weakening changes caught | At least 8 of 10 |
| Reproducibility | Same commit verified 5 times gives same verdict | All, flaky checks listed |
| Verification completion | Runs ending in pass, fail or explicit error, never silent | 100% |
| Recovery | Kill the process mid-run 10 times | 0 false completions |
| Audit completeness | Requirement, base and head commit, model, checks, outputs, decider, time | All present |
| Review effectiveness | Seeded defects you find with the report vs with the diff only | Higher with report |
| Time per change | Your active minutes, including writing checks | At most 1.5 times baseline |

With 10 to 20 tasks and one reviewer these show direction, not statistical proof. Agent output also varies between runs; record model and repeat where you can.

## 8. Final questions

| Question | Answer |
|---|---|
| Continue with OpenCode as runtime? | Yes. Pin a version; its V2 APIs and `dev` branch move |
| Smallest defensible capability? | Criteria-bound, anti-gaming verification with an evidence record. "Defensible" is unproven until Phase 0; another plugin could do it |
| Reuse? | From OpenCode: agent, models, tools, permissions, sessions. From ANCIENT: contracts, benchmark worktree harness, retry logic. From GitHub: PRs, required checks, review |
| Minimum workflow? | Criteria, isolated run, clean-checkout verification, report, human review, merge |
| Postpone? | Desktop, IDE, notes, accounts UI, multi-agent, codebase knowledge, hosting |
| Keep or redesign architecture? | Keep the existing server and CLI frozen (security and F1 fixes only). Add one small package. Supersede the desktop plan |
| First milestone? | Deploy #84, then run the baseline experiment with a throwaway script |
| Evidence before new UI? | Phase 0 and 1 targets met, 4 weeks of your own daily use, and a written list of things you could not do from CLI plus GitHub |
