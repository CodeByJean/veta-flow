---
name: veta
description: "Run the VETA lightweight agentic workflow: zero-ceremony gate, <=50-line micro-specs, isolated QA subagent review, deterministic token/graph check, and Obsidian memory harvest."
---

# VETA Workflow Skill

Keep context lean, execution fast, and verification independent.

## Step 1 — Zero-Ceremony Gate
- **Direct** (clear, low-risk): no spec; run `npm run veta:check`.
- **Micro-Spec** (contracts, data, permissions, security, architecture, integrations, or unclear requirements):
  1. Read `.veta/memory/01-architecture.md` (and only relevant ADRs/learnings).
  2. Create `.veta/specs/<slug>.md` from `.veta/templates/spec.md`. Keep it **strictly `<= 50` lines**.

## Step 2 — Build & Organic Shifts
- Implement the change following `AGENTS.md` rules.
- If implementation reveals a constraint or better design, update `## 3. Organic Shifts` in the active Micro-Spec before continuing.

## Step 3 — Isolated QA (Bias-Free Verification)
Do not self-certify Micro-Spec work in the same context. QA reviews code against the criteria and runs no commands; `veta:check` runs in Step 4:
1. Launch a separate read-only subagent (`research` or equivalent) passing **only**:
   - The active Micro-Spec path (`.veta/specs/<slug>.md`).
   - `AGENTS.md`, the modified file paths and the diff.
   - Ask it to verify the acceptance criteria and the `AGENTS.md` rules.
2. No subagents available? Review in a fresh conversation with the same inputs.
3. Fix any gaps reported before proceeding.

## Step 4 — Check & Harvest
1. Make sure the spec is committed or its criteria are covered by tests, then remove the completed `.veta/specs/<slug>.md` (specs are transient; permanent knowledge lives in `.veta/memory/`).
2. Update `.veta/memory/00-state.md` (`updated: YYYY-MM-DD` and latest milestone), keeping it concise (`AGENTS.md` + `00-state.md` combined `<= 800` tokens).
3. Add an ADR (`.veta/memory/decisions/`) or Learning (`.veta/memory/learnings/`) **only if** it holds lasting value for human teammates.
4. Run `npm run veta:check` (it runs the project verification); it must exit `0`.
