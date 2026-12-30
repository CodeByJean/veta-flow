<!-- veta:start -->
## VETA workflow
- **Ask, don't assume**: if a missing answer would change the result, or the task size is unclear, ask before coding.
- **Direct** (clear, low-risk change): implement, no spec.
- **Spec** (contracts, data, permissions, security, architecture, integrations, or important changes): load skill `veta` (`.agents/skills/veta/SKILL.md`).
- Before editing code, direct changes included, read every `.agents/skills/veta-*/SKILL.md` whose description matches the files you will touch.
- Read `.veta/memory/00-state.md` first; load memory or `.veta/history/` only when relevant.
- Before committing, run `npm run veta:check` (it runs the project verification).
<!-- veta:end -->
