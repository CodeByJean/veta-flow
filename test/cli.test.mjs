import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const cli = resolve("bin/cli.mjs");
function project(scripts = {}) {
  const dir = mkdtempSync(join(tmpdir(), "veta-"));
  writeFileSync(join(dir, "package.json"), JSON.stringify({ scripts }));
  const run = (...args) => spawnSync(process.execPath, args, { cwd: dir, encoding: "utf8" });
  const read = (p) => readFileSync(join(dir, p), "utf8");
  assert.equal(run(cli, "init").status, 0);
  return { dir, run, read, check: () => run(".veta/bin/veta.mjs", "check") };
}

test("check pasa si los comandos pasan", () => {
  assert.equal(project({ test: 'node -e "process.exit(0)"' }).check().status, 0);
});

test("check falla si un comando falla", () => {
  assert.equal(project({ test: 'node -e "process.exit(1)"' }).check().status, 1);
});

test("sin comandos no afirma que el código fue verificado", () => {
  assert.match(project().check().stdout, /code not verified/);
});

test("un AGENTS.md largo no consume el presupuesto", () => {
  const p = project();
  appendFileSync(join(p.dir, "AGENTS.md"), "x".repeat(10000));
  assert.equal(p.check().status, 0);
});

test("update conserva ediciones del usuario", () => {
  const p = project();
  writeFileSync(join(p.dir, "AGENTS.md"), p.read("AGENTS.md").replace("implement, no spec", "MI REGLA"));
  appendFileSync(join(p.dir, ".veta/bin/veta.mjs"), "// mio\n");
  for (let i = 0; i < 2; i++) assert.equal(p.run(cli, "update").status, 0);
  assert.match(p.read("AGENTS.md"), /MI REGLA/);
  assert.match(p.read(".veta/bin/veta.mjs"), /\/\/ mio/);
});

test("--dry-run no modifica nada", () => {
  const p = project();
  const before = p.read("AGENTS.md");
  assert.equal(p.run(cli, "uninstall", "--dry-run").status, 0);
  assert.equal(p.read("AGENTS.md"), before);
  assert.ok(p.read(".veta/manifest.json"));
});

test("una opción desconocida no ejecuta nada", () => {
  const p = project();
  assert.equal(p.run(cli, "uninstall", "--dryrun").status, 1);
  assert.ok(p.read(".veta/manifest.json"));
});

test("uninstall conserva memoria y archivos editados", () => {
  const p = project();
  appendFileSync(join(p.dir, ".veta/bin/veta.mjs"), "// mio\n");
  assert.equal(p.run(cli, "uninstall").status, 0);
  assert.match(p.read(".veta/bin/veta.mjs"), /\/\/ mio/);
  assert.ok(p.read(".veta/memory/00-state.md"));
  assert.throws(() => p.read(".agents/skills/veta/SKILL.md"));
  assert.doesNotMatch(p.read("AGENTS.md"), /veta:start/);
  assert.doesNotMatch(p.read("package.json"), /veta:check/);
});

test("--force reemplaza y respalda sin pisar respaldos", () => {
  const p = project();
  const file = ".veta/bin/veta.mjs";
  for (const mark of ["// uno", "// dos"]) {
    appendFileSync(join(p.dir, file), mark);
    assert.equal(p.run(cli, "update", "--force").status, 0);
    assert.doesNotMatch(p.read(file), new RegExp(mark));
  }
  assert.match(p.read(`${file}.bak`), /\/\/ uno/);
  assert.match(p.read(`${file}.bak1`), /\/\/ dos/);
});

test("avisa si quedan reglas antiguas en AGENTS.md", () => {
  const p = project();
  appendFileSync(join(p.dir, "AGENTS.md"), "\n## 1. Zero-Ceremony Gate\n");
  assert.match(p.run(cli, "update").stdout, /reglas VETA antiguas/);
});

test("sin package.json usa node y la raíz como código", () => {
  const dir = mkdtempSync(join(tmpdir(), "veta-"));
  assert.equal(spawnSync(process.execPath, [cli, "init"], { cwd: dir }).status, 0);
  const read = (p) => readFileSync(join(dir, p), "utf8");
  for (const p of ["AGENTS.md", ".agents/skills/veta/SKILL.md"]) {
    assert.doesNotMatch(read(p), /npm run/);
    assert.match(read(p), /node \.veta\/bin\/veta\.mjs check/);
  }
  assert.deepEqual(JSON.parse(read(".veta/config.json")).srcDirs, ["."]);
});

test("un historial sin resultado hace fallar el check", () => {
  const p = project();
  mkdirSync(join(p.dir, ".veta/history"), { recursive: true });
  const file = join(p.dir, ".veta/history/2026-01-01-x.md");
  writeFileSync(file, "# Spec\n\n## Result\n");
  assert.equal(p.check().status, 1);
  appendFileSync(file, "Hecho.\n");
  assert.equal(p.check().status, 0);
});

test("una configuración inválida da un error claro", () => {
  const p = project();
  writeFileSync(join(p.dir, ".veta/config.json"), "{ mal");
  const r = p.check();
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Invalid \.veta\/config\.json/);
});

test("add, update y remove de una extensión", () => {
  const p = project();
  const file = ".agents/skills/veta-vue/SKILL.md";
  assert.equal(p.run(cli, "add", "vue").status, 0);
  assert.equal(p.run(cli, "update").status, 0);
  assert.match(p.read(".veta/manifest.json"), /veta-vue/);
  assert.equal(p.run(cli, "remove", "vue").status, 0);
  assert.throws(() => p.read(file));
});

test("uninstall quita extensiones y una desconocida falla", () => {
  const p = project();
  assert.equal(p.run(cli, "add", "nada").status, 1);
  p.run(cli, "add", "vue");
  assert.equal(p.run(cli, "uninstall").status, 0);
  assert.throws(() => p.read(".agents/skills/veta-vue/SKILL.md"));
});

test("update sin novedades no marca archivos como escritos", () => {
  const out = project().run(cli, "update").stdout;
  assert.match(out, /sin cambios/);
  assert.doesNotMatch(out, /escrito /);
});

test("doctor pasa en una instalación sana y detecta problemas", () => {
  const p = project();
  assert.equal(p.run(cli, "doctor").status, 0);
  writeFileSync(join(p.dir, ".veta/config.json"), '{"verify":["npm run nada"]}');
  const r = p.run(cli, "doctor");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /ese script no existe/);
});
