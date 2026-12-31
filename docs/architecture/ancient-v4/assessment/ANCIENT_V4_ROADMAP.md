# ANCIENT V4: Roadmap

Date: 2026-12-28.

**Effort figures are my judgement.** There is no velocity history for this project. They include design, coding, debugging, tests, docs, self-review of PRs and integration. Weeks are hours divided by capacity and ignore exams and holidays. Re-estimate after Phase 0.

## 1. Critical path

```
Contain security holes → Baseline experiment → STOP/GO
  → OpenCode spike → Task + run + clean verify + report → Human review on GitHub
```

Nothing else is on it.

## 2. Phases

### Phase 0: validation (18 to 38 h)
| | |
|---|---|
| Objectives | Close the holes; find out whether the gate is worth building |
| Scope | Merge and deploy #83 and #84; one evening trying sdd-integrity; 20 real tasks with criteria and holdout tests; a throwaway script that runs checks on a clean checkout and lists changed test/CI files |
| Dependencies | OpenCode installed; a model you are allowed to use; CI green on current `main` |
| Deliverables | Results table, go/no-go note |
| Acceptance | **Go** if the script catches at least 3 of 20 runs that the baseline accepts but holdout tests reject (proposed), with active time at most 1.5 times baseline |
| Tests | Regression tests from #84; 3 seeded cheats the script must catch |
| Risks | Tasks too easy to show failures; you write checks that favour your idea. Write holdouts before any run |
| Out of scope | Any product code |

### Phase 1: minimum workflow (44 to 96 h)
| | |
|---|---|
| Objectives | One task from criteria to evidence report |
| Scope | Task file, worktree, OpenCode adapter, base-pinned checks, tamper rules, report, 2 retries |
| Dependencies | Phase 0 go; OpenCode spike passes |
| Deliverables | `gate run`, `gate verify`, `gate report`; short README |
| Acceptance | 10 real changes of your own gated; kill-test gives no false completion |
| Tests | State transitions, tamper rules, stale commit, adapter against a pinned OpenCode |
| Risks | OpenCode API changes; headless permissions; flaky checks; Windows worktree and path issues |
| Out of scope | UI, database, multiple agents |

### Phase 2: review and governance (24 to 50 h)
| | |
|---|---|
| Objectives | Evidence reaches the PR; merge depends on it |
| Scope | Bot identity, PR comment, required status check, code owners on check and CI files, findings, stale invalidation |
| Dependencies | Phase 1; GitHub plan that supports protection for the repository |
| Acceptance | With an account that has no bypass rights but can otherwise merge: a missing, failing or stale check blocks the merge; a passing check plus approval allows it. A status posted with the agent's token does not satisfy the check |
| Tests | Try to bypass it from the agent's shell and record what works |
| Risks | A local verification result published as a status is only as trustworthy as the machine and token that post it. Prefer running verification in CI. The hour estimate predates the source-locked check and credential isolation (Target Architecture, section 2) and does not include them |
| Out of scope | Custom review UI |

### Phase 3: project intelligence (16 to 40 h)
| | |
|---|---|
| Objectives | Fix a **measured** context failure |
| Scope | Decision files linked to tasks |
| Entry condition | At least 5 recorded failures caused by missing project knowledge |
| Acceptance | Fewer repeats on replayed tasks |
| Tests | Replay of those tasks |
| Out of scope | Vector store, knowledge graph |

### Phase 4: workspace and UI (20 to 50 h for a read-only report viewer)
| | |
|---|---|
| Entry condition | Phase 1 and 2 targets met, 4 weeks of daily use, written list of what CLI plus GitHub cannot do |
| Scope | Task list and evidence view, or an OpenCode GUI plugin |
| Acceptance | Review takes less time than with Markdown |
| Out of scope | IDE, editor, terminal. A desktop IDE would be far above 500 h (judgement, no bottom-up estimate) and I advise against it |

### Phase 5: expansion (not estimated)
Entry: other users meeting the evidence in the assessment §3. Candidates: isolation (L2), team use, hosted verification.

## 3. Scenario A: 4 hours per week

Cuts: 10 tasks instead of 20 (go at 2 of 10, weaker evidence); no retry loop; command checks and file-change flags only; approval is plain GitHub review.

| Milestone | Hours | Weeks |
|---|---|---|
| A1 Holes contained | 6 to 14 | 2 to 4 |
| A2 Go/no-go | 8 to 14 more | 2 to 4 more |
| A3 `verify` and report on an existing branch | 16 to 32 | 4 to 8 more |
| A4 `run` through OpenCode | 16 to 32 | 4 to 8 more |
| **Total** | **46 to 92** | **12 to 23** |

Minimum demonstrable outcome: give it a task, get a branch and a report that says which criteria passed, and catch one seeded cheat.

At 4 h a session, restarting context costs a real share of each week. Keep each PR finishable in two sessions.

**If even that is too much:** ship A3 as a GitHub Action and never build `run`. OpenCode is started by hand. This keeps nearly all the value.

## 4. Scenario B: 8 hours per week

| Milestone | Hours | Weeks |
|---|---|---|
| B1 Phase 0 | 18 to 38 | 3 to 5 |
| B2 Phase 1 | 44 to 96 | 6 to 12 more |
| B3 Phase 2 | 24 to 50 | 3 to 7 more |
| **Total** | **86 to 184** | **11 to 23** |

Still cut: Phases 3 to 5, any UI.

## 5. Minimum viable V4
Phase 0, Phase 1, and from Phase 2 only: bot identity, required check, required review. About **72 to 154 h**.

## 6. Stop rules
- Phase 0 misses its threshold: stop, fix security, use OpenCode with branch protection.
- A phase passes twice its upper estimate: stop and re-scope.
- You skip the gate on more than half your own changes over 4 weeks: the product has failed its only user.
