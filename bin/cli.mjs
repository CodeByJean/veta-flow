#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const pkgDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const tpl = (p) => readFileSync(join(pkgDir, "template", p), "utf8");
const { version } = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));
const root = process.cwd();
const cmd = process.argv[2];

// Archivos del framework: update los renueva. Todo lo demás es del proyecto.
const MANAGED = [
  ".veta/bin/veta.mjs",
  ".veta/templates/spec.md",
  ".veta/templates/adr.md",
  ".agents/skills/veta/SKILL.md",
];

const read = (p) => readFileSync(join(root, p), "utf8");
const has = (p) => existsSync(join(root, p));
const write = (p, text) => {
  mkdirSync(dirname(join(root, p)), { recursive: true });
  writeFileSync(join(root, p), text);
  console.log(`  escrito    ${p}`);
};
const hash = (t) => createHash("sha256").update(t.replace(/\r\n/g, "\n")).digest("hex");

if (cmd !== "init" && cmd !== "update") {
  console.log("Uso: veta-flow <init|update>");
  process.exit(cmd ? 1 : 0);
}
if (cmd === "update" && !has(".veta/manifest.json")) {
  console.error("VETA no está instalado aquí. Usa: veta-flow init");
  process.exit(1);
}

// Leer antes de escribir: un JSON inválido no debe dejar una instalación a medias
const pkg = has("package.json") ? JSON.parse(read("package.json")) : null;
const old = has(".veta/manifest.json") ? JSON.parse(read(".veta/manifest.json")).files : {};
const files = {};

for (const p of MANAGED) {
  const next = tpl(p);
  const current = has(p) ? read(p) : null;
  if (current === null || hash(current) === old[p] || hash(current) === hash(next)) {
    write(p, next);
    files[p] = hash(next);
  } else {
    console.log(`  conservado ${p} (tiene cambios locales; nueva versión en ${p}.new)`);
    write(`${p}.new`, next);
    if (old[p]) files[p] = old[p];
  }
}

const block = tpl("agents-block.md").trim();
const agents = has("AGENTS.md") ? read("AGENTS.md") : "# Project Agent Instructions\n";
const marked = /<!-- veta:start -->[\s\S]*?<!-- veta:end -->/;
const oldBlock = has(".veta/manifest.json") ? JSON.parse(read(".veta/manifest.json")).block : undefined;
const found = agents.match(marked)?.[0];
let blockHash = hash(block);
if (!found) {
  write("AGENTS.md", `${agents.trimEnd()}\n\n${block}\n`);
} else if (hash(found) === oldBlock || hash(found) === blockHash) {
  write("AGENTS.md", agents.replace(marked, () => block));
} else {
  console.log("  conservado AGENTS.md (editaste el bloque VETA; nueva versión en .veta/agents-block.new.md)");
  write(".veta/agents-block.new.md", `${block}\n`);
  blockHash = oldBlock;
}

const today = new Date().toISOString().slice(0, 10);
const seeds = {
  ".veta/memory/00-state.md": `---\nupdated: ${today}\nstatus: active\n---\n\n# Project State\n\n## Current Milestone\n- VETA installed.\n`,
  ".veta/memory/01-architecture.md": "# Architecture\n\n## Stack\n\n## Key Modules\n",
};
const runner = has("bun.lock") || has("bun.lockb") ? "bun" : has("pnpm-lock.yaml") ? "pnpm" : "npm";
const verify = ["lint", "typecheck", "test", "build"]
  .filter((s) => pkg?.scripts?.[s] && !pkg.scripts[s].includes("no test specified"))
  .map((s) => `${runner} run ${s}`);
seeds[".veta/config.json"] = JSON.stringify(
  { verify, srcDirs: ["src"], limits: { bootTokens: 800, specLines: 50 } }, null, 2) + "\n";
for (const [p, text] of Object.entries(seeds)) if (!has(p)) write(p, text);

write(".veta/manifest.json", JSON.stringify({ version, files, block: blockHash }, null, 2) + "\n");

if (pkg) {
  pkg.scripts ??= {};
  const script = "node .veta/bin/veta.mjs check";
  if (!pkg.scripts["veta:check"]) {
    pkg.scripts["veta:check"] = script;
    write("package.json", JSON.stringify(pkg, null, 2) + "\n");
  } else if (pkg.scripts["veta:check"] !== script) {
    console.log(`  revisa     "veta:check" ya existe; debería ser: ${script}`);
  }
} else {
  console.log("  Sin package.json: ejecuta node .veta/bin/veta.mjs check");
}
console.log(`\nVETA ${version} listo.`);
