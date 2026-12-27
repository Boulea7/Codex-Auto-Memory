import fs from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { buildRuntimeContext } from "../src/lib/runtime/runtime-context.js";
import { runCommandCapture } from "../src/lib/util/process.js";
import { makeAppConfig, writeCamConfig } from "./helpers/cam-test-fixtures.js";
import { minimalCommandPath } from "./helpers/cli-runner.js";
import { cleanupTempDirs, createTempDir } from "./helpers/session-test-support.js";

const dirs: string[] = [];
const require = createRequire(import.meta.url);
// Avoid the tsx CLI IPC socket path limit under long temporary directories.
const cli = ["--import", pathToFileURL(require.resolve("tsx")).href, path.resolve("src/cli.ts")];
const toml = require.resolve("smol-toml");
let cwd: string;
let codexBinary: string;
let tmp: string;

beforeEach(async () => {
  cwd = await fs.realpath(await createTempDir(dirs, "cam-wrapper-mcp-"));
  tmp = path.join(cwd, "temporary files");
  await fs.mkdir(tmp);
  vi.stubEnv("HOME", cwd).stubEnv("CODEX_HOME", cwd)
    .stubEnv("CAM_MANAGED_CONFIG", path.join(cwd, "managed.json"))
    .stubEnv("CAM_CODEX_SESSIONS_DIR", path.join(cwd, "sessions"));
  await fs.writeFile(path.join(cwd, "config.toml"), 'base_instructions = "PROFILE-CANARY"\n');
  const script = path.join(cwd, "codex");
  codexBinary = script;
  if (process.platform === "win32") {
    codexBinary = script + ".cmd";
    await fs.writeFile(codexBinary, `@echo off\r\n"${process.execPath}" "${script}" %*\r\n`);
  }
  await fs.writeFile(script, `#!/usr/bin/env node
const fs = require("node:fs");
const args = process.argv.slice(2);
const report = {
  args,
  leaked: /CANARY/.test(JSON.stringify(process.env)),
  injection: process.env.CAM_WRAPPER_INJECTION,
  profile: process.env.CODEX_HOME
};
if (args[1]?.startsWith("mcp_servers.")) {
  const { parse } = require(${JSON.stringify(toml)});
  const [server] = Object.values(parse(args[1]).mcp_servers);
  report.file = server.args.at(-1);
  report.startup = JSON.parse(fs.readFileSync(report.file, "utf8")).startup;
}
fs.writeFileSync("capture.json", JSON.stringify(report));
process.stdout.write(fs.readFileSync(0));
process.stderr.write("child stderr");
process.exitCode = 23;
`, { mode: 0o700 });
  await writeCamConfig(cwd, makeAppConfig(), { codexBinary });
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await cleanupTempDirs(dirs);
});

function run(args: string[], injection?: string) {
  return runCommandCapture(process.execPath, [...cli, ...args], cwd, {
    PATH: [cwd, minimalCommandPath()].join(path.delimiter),
    HOME: cwd,
    CODEX_HOME: cwd,
    TMPDIR: tmp,
    TEMP: tmp,
    USERPROFILE: cwd,
    ComSpec: process.env.ComSpec,
    SystemRoot: process.env.SystemRoot,
    CAM_MANAGED_CONFIG: process.env.CAM_MANAGED_CONFIG,
    CAM_CODEX_SESSIONS_DIR: process.env.CAM_CODEX_SESSIONS_DIR,
    CAM_WRAPPER_INJECTION: injection
  }, "stdin 输入\n");
}

async function capture() {
  return JSON.parse(await fs.readFile(path.join(cwd, "capture.json"), "utf8"));
}

it.each([
  ["run", []],
  ["exec", ["exec"]],
  ["resume", ["resume", "--last"]],
  ["exec resume", ["exec", "resume", "session-id"]]
] as const)("preserves %s arguments, streams and exit status with opt-in MCP", async (mode, prefix) => {
  const load = mode === "exec";
  await writeCamConfig(cwd, makeAppConfig(), { codexBinary, sessionContinuityAutoLoad: load });
  const runtime = await buildRuntimeContext(cwd);
  await runtime.syncService.memoryStore.remember("project", "workflow", "test", "DURABLE-CANARY", [], "note");
  const empty = { goal: "", confirmedWorking: [], triedAndFailed: [], notYetTried: [],
    incompleteNext: [], filesDecisionsEnvironment: [] };
  await runtime.sessionContinuityStore.saveSummary({
    project: { ...empty, goal: "CONTINUITY-CANARY" }, projectLocal: empty
  }, "project");

  const forwarded = ["-C", ".", "-c", 'model="my model"', "--", "--remote", "-C", "a b", "--help"];
  const result = run([...(mode === "run" ? ["run"] : prefix), ...forwarded], "mcp");
  expect(result).toEqual({ stdout: "stdin 输入\n", stderr: "child stderr", exitCode: 23 });
  const { args, leaked, startup, file, injection, profile } = await capture();
  expect(injection).toBeUndefined();
  expect(profile).toBe(cwd);
  expect(args).toEqual(["-c", expect.stringMatching(/^mcp_servers\.cam_startup_/), ...prefix, ...forwarded]);
  expect(args.join(" ")).not.toContain("CANARY");
  expect(leaked).toBe(false);
  expect(startup).toContain("# Resume Context");
  expect(startup).toContain("# Codex Auto Memory");
  expect(startup).toContain("DURABLE-CANARY");
  expect(startup).not.toContain("PROFILE-CANARY");
  expect(startup.includes("CONTINUITY-CANARY")).toBe(load);
  await expect(fs.stat(path.dirname(file))).rejects.toMatchObject({ code: "ENOENT" });
});

it("keeps base instructions by default", async () => {
  expect(run(["exec", "-"]).exitCode).toBe(23);
  expect((await capture()).args).toEqual([
    "-c", expect.stringMatching(/^base_instructions=.*PROFILE-CANARY.*# Codex Auto Memory/), "exec", "-"
  ]);
});

it("cleans up the snapshot if Codex cannot start", async () => {
  await writeCamConfig(cwd, makeAppConfig(), { codexBinary: path.join(cwd, "missing-codex") });
  const result = run(["exec", "-"], "mcp");
  expect(result.exitCode).toBe(1);
  expect(result.stderr).toContain("ENOENT");
  expect((await fs.readdir(tmp)).filter((name) => name.startsWith("cam-startup-"))).toEqual([]);
});

it.each(["--cd=..", "--remote=ws://example.invalid"])("rejects %s before starting Codex", async (arg) => {
  const result = run(["run", arg], "mcp");
  expect(result.exitCode).toBe(1);
  expect(result.stderr).toContain("CAM startup MCP requires");
  await expect(capture()).rejects.toMatchObject({ code: "ENOENT" });
});
