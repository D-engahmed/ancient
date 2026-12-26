# ANCIENT V4 — Provider and Account Policy

**Canonical provider runtime:** OpenCode.
**Applies to:** ANCIENT Desktop V4 and its ANCIENT Runtime Adapter.

## 1. Product promise

ANCIENT should make it straightforward to connect model access the user is legitimately entitled to use: supported subscription logins, API keys, OpenCode free models, external free-tier providers, and local models.

It must not imply that an arbitrary email address unlocks a paid model, that all accounts have independent quotas, or that switching accounts creates new entitlement.

## 2. Supported access categories

| Access category | V4 handling | Important limitation |
|---|---|---|
| OpenCode free models | Show the current free catalog after connecting an OpenCode Console account | Availability and daily request limits are controlled by OpenCode and may change |
| OpenCode Go | Show as a separate optional paid subscription if the account has it | Paid models share the plan allowance; model switching does not create a new allowance |
| ChatGPT Plus/Pro | Use OpenCode's supported ChatGPT sign-in | Requires an eligible ChatGPT plan; usage is subject to that plan's limits |
| Claude Agent | Use the supported Claude Code sign-in and Claude Agent integration | Requires supported Claude Code installation and an eligible Claude plan/account |
| OpenRouter and other API providers | Use their supported OpenCode integrations and user-owned API key | Free-tier models have their own availability, rate limits, terms, and possible upstream downtime |
| Local model endpoints | Connect supported local OpenAI-compatible runtimes such as Ollama/LM Studio/vLLM where supported | No hosted API allowance, but the user's hardware, RAM, VRAM, power, and local runtime capacity are consumed |

The email address identifies an account. It is not itself a model entitlement, API key, or quota guarantee.

## 3. Multiple accounts

OpenCode's auth flow supports adding another credential for integrations that expose multiple login methods or stored credentials. Its account commands can list saved credentials and activate a selected credential.

V4 may provide a first-class account-management view over those supported operations:

- Add account through the provider's official OAuth/API-key flow.
- List accounts with a redacted identity label, auth method, connection status, and active indicator.
- Rename a saved account where supported.
- Manually activate a saved account.
- Remove/disconnect an account through the provider's supported disconnect flow.
- Display provider error/limit state only when observed from a real provider response.

The app must not create fake accounts, harvest browser cookies, extract credentials from unrelated applications, or automate repeated sign-ups.

### No automatic quota evasion

V4 will not rotate accounts automatically when one account reaches a rate limit, daily cap, or subscription allowance. A 429 is not a signal to silently retry the same request through another email.

Permitted recovery behavior:

1. Preserve the failed request and its session context.
2. Show the provider error and any real retry/reset metadata it supplied.
3. Offer an opted-in alternative provider, free model, or local model where the task and policy allow it.
4. Allow the user to manually select a different legitimately connected account when the provider's terms allow that use.
5. Record provider/model/account provenance for diagnostics without storing secrets.

The user can connect multiple providers to avoid dependence on a single service, but this is provider diversity and resilience — not quota bypass.

## 4. Secret-handling boundary

OpenCode owns provider credentials. ANCIENT must not become a second credential vault.

- Credential access happens inside a trusted local adapter/runtime boundary.
- The account DTO exposed to Rust Desktop is allowlisted and redacted.
- Never return raw credential objects to the UI. The OpenCode credential API documentation describes privileged credential listing that may include secret values; treat it as sensitive even on loopback.
- Never persist OAuth access/refresh tokens, API keys, authorization codes, or provider headers in ANCIENT PostgreSQL.
- Never include secrets in tracing spans, error messages, event payloads, screenshots, fixtures, telemetry, or crash reports.
- Do not log entire request/response bodies for authentication or model requests.
- Enforce loopback binding and authenticated local communication. If the server is remote, require a separate threat model and credential-isolation design.
- The first V4 target is a single-user local desktop. Multi-user hosting requires isolated OpenCode runtime/credential stores per user.

## 5. Model selection and fallback

V4 model selection is policy-driven and visible:

- User-selected model remains the default for explicit requests.
- A free-first or low-cost policy may route eligible simple tasks to a configured free/local model only when the user enables it.
- Complex tasks stay on the selected capable model unless the user explicitly chooses another route.
- Tool, vision, context, and reasoning requirements must be checked before fallback.
- A fallback must never pretend that the original model completed the request.
- A provider/model switch mid-session must preserve canonical session context through OpenCode's supported mechanisms.
- Unknown cost/usage must be shown as unavailable, never fabricated as zero.

The current ANCIENT free-first router and provider registry are useful legacy code and reference material, but V4 must not maintain a second provider authority alongside OpenCode for the same execution path.

## 6. Quota reporting

- Persist provider-reported limits/reset metadata only when the provider response supplies enough evidence.
- Distinguish account-specific quota from shared upstream provider rate limiting.
- Distinguish daily request caps from subscription allowances and API billing limits.
- Do not infer separate quota pools from separate email addresses.
- Do not show a precise quota countdown when the provider did not provide a reset time.
- Avoid automated retry storms. Retry only transient failures within a bounded budget and only when the operation is safe to retry.

## 7. Official references checked 2026-12-25

Provider terms and plan eligibility can change; recheck before provider implementation:

- OpenCode Providers: https://opencode.ai/docs/providers/
  - Documents ChatGPT Plus/Pro sign-in and Claude Agent integration.
- OpenCode CLI Providers: https://opencode.ai/docs/cli/providers/
  - Documents adding another account and listing/activating/renaming/deleting stored credentials.
- OpenCode Models: https://opencode.ai/docs/models/
  - Documents the OpenCode free-model catalog behavior and server option to hide free models.
- OpenCode Go: https://opencode.ai/docs/console/go/
  - Documents Go as an optional paid subscription and its shared allowance model.
- OpenCode Privacy Policy: https://opencode.ai/legal/privacy-policy
  - Describes local storage of certain provider sign-in tokens and account details.

Implementation must follow the current provider documentation, not hardcoded assumptions captured in this planning document.
