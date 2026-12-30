#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const pkgDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const raw = (p) => readFileSync(join(pkgDir, "template", p), "utf8");
const { version } = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));
const root = process.cwd();
// Las instrucciones deben nombrar un comando que exista en este proyecto
const checkCommand = () => !has("package.json") ? "node .veta/bin/veta.mjs check"
  : has("bun.lock") || has("bun.lockb") ? "bun run veta:check"
  : has("pnpm-lock.yaml") ? "pnpm run veta:check" : "npm run veta:check";
const tpl = (p) => p.endsWith(".md") ? raw(p).replaceAll("npm run veta:check", checkCommand()) : raw(p);
const [cmd, ...args] = process.argv.slice(2);
const flags = args.filter((a) => a.startsWith("-"));
const names = args.filter((a) => !a.startsWith("-"));
const available = readdirSync(join(pkgDir, "extensions"));
const extPath = (n) => `.agents/skills/veta-${n}/SKILL.md`;
const dry = flags.includes("--dry-run");
const force = flags.includes("--force");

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
  if (has(p) && read(p).replace(/\r\n/g, "\n") === text.replace(/\r\n/g, "\n")) {
    console.log(`  sin cambios ${p}`);
    return;
  }
  if (!dry) {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(join(root, p), text);
  }
  console.log(`  ${dry ? "escribiría" : "escrito   "} ${p}`);
};
const hash = (t) => createHash("sha256").update(t.replace(/\r\n/g, "\n")).digest("hex");

// Una opción mal escrita (--dryrun) no debe terminar modificando archivos
const needsName = cmd === "add" || cmd === "remove";
if (!["init", "update", "uninstall", "add", "remove", "doctor"].includes(cmd) || names.length !== (needsName ? 1 : 0) || flags.some((f) => !["--dry-run", "--force"].includes(f)) || (force && cmd === "uninstall")) {
  console.log("Uso: veta-flow <init|update|doctor|uninstall|add EXT|remove EXT> [--dry-run] [--force (solo init y update)]");
  process.exit(cmd ? 1 : 0);
}
if (cmd !== "init" && !has(".veta/manifest.json")) {
  console.error("VETA no está instalado aquí. Usa: veta-flow init");
  process.exit(1);
}

// Leer antes de escribir: un JSON inválido no debe dejar una instalación a medias
const pkg = has("package.json") ? JSON.parse(read("package.json")) : null;
const old = has(".veta/manifest.json") ? JSON.parse(read(".veta/manifest.json")).files : {};
const files = {};
const manifestNow = has(".veta/manifest.json") ? JSON.parse(read(".veta/manifest.json")) : {};
let extensions = manifestNow.extensions ?? [];
if (needsName && !available.includes(names[0])) {
  console.error(`Extensión desconocida: ${names[0]}. Disponibles: ${available.join(", ")}`);
  process.exit(1);
}

const marked = /<!-- veta:start -->[\s\S]*?<!-- veta:end -->/;

// Diagnóstico de solo lectura: no escribe ni ejecuta comandos del proyecto
if (cmd === "doctor") {
  let problems = 0;
  const report = (level, text) => {
    if (level === "ERROR") problems++;
    console.log(`  ${level.padEnd(6)}${text}`);
  };
  if (manifestNow.version !== version) report("AVISO", `instalada ${manifestNow.version}, disponible ${version}: ejecuta update`);
  for (const [p, installed] of Object.entries(manifestNow.files)) {
    if (!has(p)) report("ERROR", `falta ${p}: ejecuta update`);
    else if (hash(read(p)) !== installed) report("AVISO", `${p} tiene cambios locales`);
    if (has(`${p}.new`)) report("AVISO", `revisa y borra ${p}.new`);
  }
  const agents = has("AGENTS.md") ? read("AGENTS.md") : "";
  if (!marked.test(agents)) report("ERROR", "AGENTS.md no tiene el bloque VETA: ejecuta update");
  if (/^##.*(Zero-Ceremony Gate|Lazy Context Protocol)/m.test(agents.replace(marked, ""))) {
    report("AVISO", "AGENTS.md repite reglas VETA antiguas fuera del bloque");
  }
  try {
    const config = JSON.parse(read(".veta/config.json"));
    const verify = config.verify ?? [];
    if (!Array.isArray(verify)) report("ERROR", '"verify" debe ser una lista');
    else if (!verify.length) report("AVISO", "verify está vacío: check no prueba tu código");
    else for (const command of verify) {
      const script = command.match(/^(?:npm|pnpm|bun) run (\S+)/)?.[1];
      if (script && !pkg?.scripts?.[script]) report("ERROR", `verify usa "${command}" y ese script no existe`);
    }
    for (const dir of config.srcDirs ?? ["src"]) if (!has(dir)) report("AVISO", `srcDirs apunta a "${dir}", que no existe`);
  } catch (err) {
    report("ERROR", `.veta/config.json: ${err.message}`);
  }
  console.log(problems ? `\n${problems} error(es).` : "\nSin errores.");
  process.exit(problems ? 1 : 0);
}

if (cmd === "remove") {
  const p = extPath(names[0]);
  if (!extensions.includes(names[0])) {
    console.error(`La extensión ${names[0]} no está instalada.`);
    process.exit(1);
  }
  if (has(p) && hash(read(p)) === manifestNow.files[p]) {
    if (!dry) rmSync(join(root, p));
    console.log(`  ${dry ? "borraría" : "borrado "}   ${p}`);
  } else if (has(p)) console.log(`  conservado ${p} (tiene cambios locales)`);
  delete manifestNow.files[p];
  manifestNow.extensions = extensions.filter((n) => n !== names[0]);
  write(".veta/manifest.json", JSON.stringify(manifestNow, null, 2) + "\n");
  process.exit(0);
}
if (cmd === "add") extensions = [...new Set([...extensions, names[0]])];
// Archivos a instalar: el núcleo más las extensiones elegidas
const targets = [
  ...MANAGED.map((p) => [p, () => tpl(p)]),
  ...extensions.map((n) => [extPath(n), () => readFileSync(join(pkgDir, "extensions", n, "SKILL.md"), "utf8")]),
];

// Quita solo lo que VETA instaló y nadie editó; memoria y config son tuyas
if (cmd === "uninstall") {
  const manifest = JSON.parse(read(".veta/manifest.json"));
  const remove = (p) => {
    if (!dry) rmSync(join(root, p));
    console.log(`  ${dry ? "borraría" : "borrado "}   ${p}`);
  };
  for (const [p, installed] of Object.entries(manifest.files)) {
    if (!has(p)) continue;
    if (hash(read(p)) === installed) remove(p);
    else console.log(`  conservado ${p} (tiene cambios locales)`);
  }
  if (has("AGENTS.md")) {
    const agents = read("AGENTS.md");
    const found = agents.match(marked)?.[0];
    if (found && hash(found) === manifest.block) write("AGENTS.md", agents.replace(marked, () => "").trimEnd() + "\n");
    else if (found) console.log("  conservado bloque VETA de AGENTS.md (tiene cambios locales)");
  }
  if (pkg?.scripts?.["veta:check"] === "node .veta/bin/veta.mjs check") {
    delete pkg.scripts["veta:check"];
    write("package.json", JSON.stringify(pkg, null, 2) + "\n");
  }
  remove(".veta/manifest.json");
  process.exit(0);
}

for (const [p, source] of targets) {
  const next = source();
  const current = has(p) ? read(p) : null;
  if (current === null || hash(current) === old[p] || hash(current) === hash(next)) {
    write(p, next);
    files[p] = hash(next);
  } else if (force) {
    // Reemplaza, pero nunca sin respaldo ni pisando un respaldo anterior
    let backup = `${p}.bak`;
    for (let i = 1; has(backup); i++) backup = `${p}.bak${i}`;
    write(backup, current);
    write(p, next);
    files[p] = hash(next);
  } else {
    console.log(`  ${dry ? "conservaría" : "conservado "} ${p} (difiere; nueva versión en ${p}.new; --force reemplaza con respaldo)`);
    write(`${p}.new`, next);
    if (old[p]) files[p] = old[p];
  }
}

const block = tpl("agents-block.md").trim();
const agents = has("AGENTS.md") ? read("AGENTS.md") : "# Project Agent Instructions\n";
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

if (/^##.*(Zero-Ceremony Gate|Lazy Context Protocol)|\*\*Verification & Harvest\*\*/m.test(agents.replace(marked, ""))) {
  console.log("  aviso      AGENTS.md tiene reglas VETA antiguas fuera del bloque; bórralas para no duplicarlas");
}

// Fecha local: toISOString() usa UTC y en Chile puede dar el día siguiente
const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
const seeds = {
  ".veta/memory/00-state.md": `---\nupdated: ${today}\nstatus: active\n---\n\n# Project State\n\n## Current Milestone\n- VETA installed.\n`,
  ".veta/memory/01-architecture.md": "# Architecture\n\n## Stack\n\n## Key Modules\n",
};
const runner = has("bun.lock") || has("bun.lockb") ? "bun" : has("pnpm-lock.yaml") ? "pnpm" : "npm";
const verify = ["lint", "typecheck", "test", "build"]
  .filter((s) => pkg?.scripts?.[s] && !pkg.scripts[s].includes("no test specified"))
  .map((s) => `${runner} run ${s}`);
seeds[".veta/config.json"] = JSON.stringify(
  { verify, srcDirs: has("src") ? ["src"] : ["."], limits: { bootTokens: 800, specLines: 50 } }, null, 2) + "\n";
for (const [p, text] of Object.entries(seeds)) if (!has(p)) write(p, text);

write(".veta/manifest.json", JSON.stringify({ version, files, block: blockHash, extensions }, null, 2) + "\n");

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
console.log(dry ? "\nSimulación: no se modificó nada." : `\nVETA ${version} listo.`);
