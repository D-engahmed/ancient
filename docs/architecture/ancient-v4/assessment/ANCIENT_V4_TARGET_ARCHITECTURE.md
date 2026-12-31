# ANCIENT V4: Target Architecture (proposed)

Date: 2026-12-28. Nothing here is implemented. OpenCode integration points come from its source and docs and need a spike.

## 1. Shape

One new local package (working name `gate`), a CLI. No new server, database or UI.

```mermaid
flowchart LR
  H[Human] -->|criteria and checks| G[ANCIENT gate]
  G -->|task and worktree| O[OpenCode]
  O -->|commits| W[(Task branch)]
  G -->|clean checkout of head| V[Verification]
  W --> V
  V -->|evidence| G
  G -->|report and status| PR[GitHub PR]
  H -->|review and approve| PR
  PR -->|branch protection| M[Merge]
```

**OpenCode executes. ANCIENT judges evidence. GitHub enforces the merge. The human decides.**

## 2. Trust boundary, stated honestly

The agent can run a shell as your OS user. Anything that user can write, the agent can write: gate state, check files, a local approval. Plugin hooks and permissions reduce accidents; they are not a boundary against a shell.

| Level | Protection | When |
|---|---|---|
| L0 | State outside the worktree, hashes recorded, deny rules in OpenCode | MVP. Stops mistakes, not a determined agent |
| L1 | Merge authority in GitHub: agent pushes with a separate bot account or token without admin or bypass rights; required check locked to a dedicated GitHub App, and review | MVP where the plan supports it. **This is the real approval control, under the conditions below** |
| L2 | Agent runs in a container or VM that sees only the worktree and holds no approval or admin credentials | Before trusting it with secrets or other people's code |

L1 holds only if all of these are true:

- **The check has a fixed source.** By default anyone with write access can set any status check, so require it from one GitHub App whose key the agent cannot read ([GitHub docs](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)). "GitHub Actions" as the source is weaker: every workflow in the repository reports under it.
- **The agent cannot edit the checker.** Its token has no permission to change workflow files or to set commit statuses.
- **Your own credentials are out of its reach.** If the agent runs as your OS user and can use your `gh` login or SSH key, it can act as you, and L1 is no stronger than L0. Use a separate OS user or a container.

Even then, a check that runs the agent's code can be fooled by that code. It catches mistakes reliably, not a determined agent.

GitHub does not let a PR's author approve it, so if the agent opens PRs under your account you cannot give the required approval. Use a bot identity.

## 3. Workflow

`requirement → architecture → implementation → verification → human review → merge`

| State | Inputs / outputs | Who | Persisted | Validation | Failure and retry | Human approval | Audit |
|---|---|---|---|---|---|---|---|
| Requirement | Human text / task id, criteria, a check per criterion, base commit | Human; gate records | `task.json` | Every criterion has a check or is marked manual | Reject incomplete task | Yes: criteria are frozen by the human | author, time, hash |
| Architecture (skip for small changes) | Task / short plan, files likely touched | OpenCode drafts, human accepts | `plan.md` | Human reading | Revise | Yes when used | plan hash |
| Implementation | Task, plan / commits on a task branch in a worktree | OpenCode | session id, model, head commit | Run ended; diff is not empty | Timeout or crash: `failed`. Retry only in a fresh worktree or from a recorded commit | Tool prompts, per OpenCode permissions | session export reference |
| Verification | Head commit; checks from the **base** commit / per-check result | Gate only | `verify-<sha>.json`, logs | Clean checkout; exit codes; tamper rules | Fail: send output back to OpenCode, at most 2 times. Error (infra) is not a fail and not a pass | No | command, exit code, duration, output hash |
| Human review | Report, diff / approve, request changes, findings | Human | `review.json` and the PR review | Review names the head commit | Changes requested returns to implementation | **Required** | reviewer, commit, time |
| Merge | Approved PR / merged commit | Human via GitHub | merge commit id | Approved commit equals head; checks passed on it | New commit invalidates verification and approval | **Required** | who, when, which evidence |

Rules:
- A successful agent response changes no verdict.
- The system never approves its own work, and `approve` is never a tool the agent can call.
- Status is derived from recorded evidence for the current head commit, never set by hand.

```mermaid
stateDiagram-v2
  [*] --> Defined
  Defined --> Implementing
  Implementing --> Verifying
  Implementing --> Failed
  Verifying --> Implementing: check failed, retries left
  Verifying --> Failed: retries used up
  Verifying --> Error: infrastructure
  Error --> Verifying: rerun
  Verifying --> AwaitingReview: all required checks pass
  AwaitingReview --> Implementing: changes requested
  AwaitingReview --> Approved
  Approved --> Verifying: head commit changed
  Approved --> Merged
  Merged --> [*]
  Failed --> [*]
```

## 4. Boundaries

### A. Execution runtime (OpenCode)
- Integrate through the server API or SDK. The gate needs: create session in a directory, send prompt, wait or stream to completion, cancel, read diff and export.
- Pin the OpenCode version. Keep its types inside one adapter file.
- Failures: server not reachable, provider limit, stream lost, permission waiting with nobody there. Each becomes `failed` or `error` with a reason, never `done`.
- Spike first: can a headless run be driven with permissions that need no human and still deny dangerous actions?

### B. Orchestration
A small state machine over files. One task, one agent. No task graph, teams or strategies.

### C. Project intelligence
`DECISIONS.md` and instruction files that OpenCode already reads. No vector store or knowledge graph without a measured retrieval failure.

### D. Verification
| Check | MVP |
|---|---|
| Acceptance commands | Yes |
| Typecheck, unit tests, build (your repo's commands) | Yes |
| Format, lint | Optional |
| Integration, security scan | Later |

Tamper rules (flag, require explicit human acknowledgement): test files deleted or edited; skip or only markers added; assertions removed; check config, CI workflows, `package.json` scripts, lockfile or coverage settings changed. These are heuristics with false positives and misses.

Output: JSON for machines, one Markdown page for the human, both naming the commit.

Verification runs untrusted code. Run it without your secrets in the environment, and in a container when L2 applies.

### E. Review and governance
Status, findings (severity, file, note), evidence links, open risks, merge eligibility = required checks pass on head **and** human approval of head **and** no unacknowledged tamper flag. Where GitHub is used, GitHub holds approval.

### F. UI and workspace (defined now, built later)
- **Models:** workspace = one git repository. Project = its `.ancient/` check configuration. Task → runs → verifications → review.
- **Task lifecycle:** the state diagram above.
- **Review experience:** verdict per criterion first, tamper flags second, diff third.
- **Execution visibility:** link to the OpenCode session; do not rebuild it.
- **Navigation, if a UI ever exists:** task list, task detail, evidence view.
- MVP surface: CLI, Markdown report, PR comment.

## 5. Data

```
~/.ancient/<repo-id>/tasks/<task-id>/
  task.json        criteria, base commit, hashes
  events.jsonl     append-only history
  verify-<sha>/    results and logs
  review.json
```

Redact secrets before writing logs. Files are not tamper-proof; the durable record is the report attached to the PR.

## 6. Reuse from ANCIENT
`contracts` event and status types; `benchmark` worktree handling; bounded retry from `execution`; the path-containment helper. Do not depend on the server, Prisma or Clerk.
