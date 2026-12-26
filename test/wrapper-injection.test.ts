import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { runWrappedCodex } from "../src/lib/commands/wrapper.js";
import { MemoryStore } from "../src/lib/domain/memory-store.js";
import { detectProjectContext } from "../src/lib/domain/project-context.js";
import * as resume from "../src/lib/domain/resume-context.js";
import { SessionContinuityStore } from "../src/lib/domain/session-continuity-store.js";
import * as startup from "../src/lib/domain/startup-memory.js";
import * as config from "../src/lib/runtime/codex-config.js";
import * as commands from "../src/lib/util/process.js";
import { makeAppConfig, writeCamConfig } from "./helpers/cam-test-fixtures.js";
import { cleanupTempDirs, createTempDir, writeWrapperMockCodex } from "./helpers/session-test-support.js";

const tempDirs: string[] = [];

afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await cleanupTempDirs(tempDirs);
});

async function prepare() {
  const cwd = await createTempDir(tempDirs, "cam-injection-");
  const sessions = path.join(cwd, "sessions");
  vi.stubEnv("HOME", cwd);
  vi.stubEnv("USERPROFILE", cwd);
  const codexHome = path.join(cwd, ".codex");
  await fs.mkdir(codexHome);
  vi.stubEnv("CODEX_HOME", codexHome);
  vi.stubEnv("CAM_MANAGED_CONFIG", path.join(cwd, "managed.json"));
  vi.stubEnv("CAM_CODEX_SESSIONS_DIR", sessions);
  const settings = makeAppConfig({
    autoMemoryDirectory: path.join(cwd, "memory"),
    sessionContinuityAutoLoad: true,
    sessionContinuityAutoSave: true
  });
  await writeCamConfig(cwd, {}, { ...settings });
  return { cwd, sessions, settings };
}

it("only skips startup preparation for the exact off value", async () => {
  const { cwd } = await prepare();
  const launch = vi.spyOn(commands, "runCommand").mockResolvedValue(17);
  const compile = vi.spyOn(startup, "compileStartupMemory");
  const context = vi.spyOn(resume, "buildSessionResumeContext");
  const instructions = vi.spyOn(config, "readCodexBaseInstructions");
  const args = ["-c", 'model="caller"', "--", "two words", "-"];
  vi.stubEnv("CAM_WRAPPER_INJECTION", "off");
  for (const mode of ["run", "exec", "resume"] as const) {
    expect(await runWrappedCodex(cwd, mode, args)).toBe(17);
    expect(launch.mock.lastCall?.slice(0, 3)).toEqual([
      "codex", mode === "run" ? args : [mode, ...args], cwd
    ]);
  }
  expect(launch).toHaveBeenCalledTimes(3);
  expect(compile).not.toHaveBeenCalled();
  expect(context).not.toHaveBeenCalled();
  expect(instructions).not.toHaveBeenCalled();

  for (const value of [undefined, "", "OFF", "off ", "false", "0"]) {
    vi.stubEnv("CAM_WRAPPER_INJECTION", value);
    expect(await runWrappedCodex(cwd, "exec", args)).toBe(17);
    expect(launch.mock.lastCall?.slice(0, 3)).toEqual([
      "codex", ["-c", expect.stringContaining("base_instructions="), "exec", ...args], cwd
    ]);
  }
});

it("still syncs durable memory and saves continuity after exec resume with injection off", async () => {
  const { cwd, sessions, settings } = await prepare();
  vi.stubEnv("CAM_WRAPPER_INJECTION", "off");
  const { capturedArgsPath, mockCodexPath } = await writeWrapperMockCodex(cwd, sessions, {
    sessionId: "wrapped-resume",
    message: "Always run pnpm test before submitting."
  });
  await writeCamConfig(cwd, {}, { ...settings, codexBinary: mockCodexPath });
  expect(await runWrappedCodex(cwd, "exec", ["resume", "--last", "-"])).toBe(0);
  expect(JSON.parse(await fs.readFile(capturedArgsPath, "utf8"))).toEqual(["exec", "resume", "--last", "-"]);
  const project = detectProjectContext(cwd);
  const store = new MemoryStore(project, settings);
  expect(await fs.readFile(store.getSyncAuditPath(), "utf8")).toContain("wrapped-resume");
  const continuity = new SessionContinuityStore(project, settings);
  expect((await continuity.readLatestAuditEntry())?.trigger).toBe("wrapper-auto-save");
});
