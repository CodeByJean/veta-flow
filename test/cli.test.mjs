import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, appendFileSync } from "node:fs";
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
