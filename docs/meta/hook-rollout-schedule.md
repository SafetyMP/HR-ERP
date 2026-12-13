# Hook rollout schedule (v4)

This is the historical v4 rollout. The [hook registration file](../../_archives/harness-v4/20260717T201555Z/.cursor/hooks.json) is archived. The [current checks](../../AGENTS.md#commands) use shared libraries. A mode setting alone does not register IDE hooks.

The schedule used [`.cursor/governance/hook-mode.json`](../../.cursor/governance/hook-mode.json).

Check current mode: `npm run governance:hooks:status`  
Runtime health (local IDE): `npm run governance:audit` · `npm run governance:audit:write` → [agent-governance-alarp/audit-latest.json](../../specs/features/agent-governance-alarp/audit-latest.json)

## Dates

| Date | Key | Effect |
|------|-----|--------|
| 2026-05-28 | `enforceAfter` | Global hook mode → enforce (unless `GOVERNANCE_HOOK_MODE` override) |
| 2026-06-06 | `laneStateShadowUntil` ends | Session lane state authoritative for gap reports |
| 2026-06-13 | `handoffDiscoverStrictFrom` | T2+ diffs must have discoverable `specs/**/orchestrator-handoff.json` |
| 2026-06-20 | `preToolUseDenyT3From` | T3+ builder Tasks **denied** until counsel lane started ([pre-tool-use.mjs](../../_archives/harness-v4/20260717T201555Z/.cursor/hooks/pre-tool-use.mjs)) |
| 2026-06-28 | `routerHintsEnforceFrom` | Adaptation router hints shadow → enforce |

## Dynamic enforcement in the v4 scripts

The tables describe capabilities of the historical scripts. The archived registration lists Python hooks. It does not show that every JavaScript event described here ran.

Configured in `hook-mode.json` → `dynamicEnforcement` ([hook-dynamic.mjs](../../.cursor/hooks/hook-dynamic.mjs)):

| Behavior | When |
|----------|------|
| **governance-lint plan + diff** | Working-tree fingerprint changes, session start (`force`), or `enabled: false` |
| **Full PO / collaboration inject** | First prompt, tier/path/phase change, incomplete lanes |
| **Compact reminder** | Stable tier/path every `poInjectEveryN` messages (configured as 10) |
| **Skip context inject** | Stable chat between reminders — enforcement hooks (shell/MCP/Task) still apply |

Audit: `.cursor/hooks-output/audit.log` includes `inject_profile` and `governance_cache` on `beforeSubmitPrompt`.

## Pre-rollout practice

1. Every harness/meta PR: handoff JSON with all **Required lanes** from `npm run governance:lint`
2. T3 regulated work: run readonly `counsel` Task before builder (even before June 20)
3. Session start injects operator loop — complete lint → plan before `/multitask`

## Counsel-before-builder

**Primary v4 hook:** [counsel-fallback.mjs](../../.cursor/hooks/counsel-fallback.mjs) on `beforeSubmitPrompt` — denies T3+ builder intent until `counsel` lane in session state. Shadow: `GOVERNANCE_COUNSEL_FALLBACK=shadow`.

**Secondary:** `pre-tool-use.mjs` (when Cursor invokes `preToolUse` for Task):

- Before `preToolUseDenyT3From`: logs + ledger signal; allows builder with hook note
- On/after date in enforce mode: denies Task until counsel appears in lane state

Critical lanes for T3+: `counsel`, `sentinel`, `ai_governance_reviewer` ([lane-state.mjs](../../.cursor/hooks/lane-state.mjs)).

## Related

- [cursor-3-native-runtime.md](cursor-3-native-runtime.md)
- [agent-team-map.md](agent-team-map.md)
