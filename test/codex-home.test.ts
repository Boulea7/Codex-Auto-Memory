import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listRolloutFiles } from "../src/lib/domain/rollout.js";
import { inspectMcpDoctor } from "../src/lib/integration/mcp-doctor.js";
import { readCodexBaseInstructions } from "../src/lib/runtime/codex-config.js";
import { CodexExtractor } from "../src/lib/extractor/codex-extractor.js";
import * as processes from "../src/lib/util/process.js";
import { codexChildEnv, resolveCodexHome } from "../src/lib/util/codex-home.js";

let home: string;
let project: string;
let defaultProfile: string;

async function writeProfile(profile: string, name: string): Promise<string> {
  const sessions = path.join(profile, "sessions");
  const rollout = path.join(sessions, `rollout-${name}.jsonl`);
  await fs.mkdir(sessions, { recursive: true });
  await fs.writeFile(rollout, JSON.stringify({
    type: "session_meta",
    payload: { id: name, cwd: project, timestamp: "2026-03-15T00:00:00Z" }
  }));
  await fs.writeFile(path.join(profile, "config.toml"), `base_instructions = "${name}"\n`);
  return rollout;
}

beforeEach(async () => {
  home = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "cam-profile-")));
  vi.stubEnv("HOME", home);
  vi.stubEnv("USERPROFILE", home);
  project = path.join(home, "project");
  defaultProfile = path.join(home, ".codex");
  await fs.mkdir(project);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await fs.rm(home, { recursive: true, force: true });
});

describe("Codex runtime profile", () => {
  it("isolates sessions, wrapper config and global MCP wiring for the same project", async () => {
    const other = path.join(home, "other profile");
    const first = await writeProfile(defaultProfile, "first");
    const second = await writeProfile(other, "second");
    await fs.appendFile(path.join(other, "config.toml"), [
      "[mcp_servers.codex_auto_memory]",
      'command = "cam"',
      'args = ["mcp", "serve"]',
      `cwd = ${JSON.stringify(project)}`
    ].join("\n"));

    vi.stubEnv("CODEX_HOME", other);
    expect(await listRolloutFiles()).toEqual([second]);
    expect(await readCodexBaseInstructions()).toBe("second");
    const report = await inspectMcpDoctor({ cwd: project, host: "codex" });
    expect(report.hosts[0]?.alternateWiring.valid).toBe(true);

    vi.stubEnv("CODEX_HOME", "");
    expect(await listRolloutFiles()).toEqual([first]);
    expect(await readCodexBaseInstructions()).toBe("first");
    const fallback = await inspectMcpDoctor({ cwd: project, host: "codex" });
    expect(fallback.hosts[0]?.alternateWiring.detected).toBe(false);
  });

  it("uses only the selected profile even when empty and respects a sessions override", async () => {
    const first = await writeProfile(defaultProfile, "first");
    vi.stubEnv("CODEX_HOME", project);
    expect(await listRolloutFiles()).toEqual([]);
    expect(await readCodexBaseInstructions()).toBe("");
    vi.stubEnv("CAM_CODEX_SESSIONS_DIR", path.dirname(first));
    expect(await listRolloutFiles()).toEqual([first]);
    expect(await readCodexBaseInstructions()).toBe("");
  });

  it("resolves relative paths and leaves whitespace intact", async () => {
    vi.stubEnv("CODEX_HOME", path.relative(process.cwd(), project));
    expect(resolveCodexHome()).toBe(project);
    vi.stubEnv("CODEX_HOME", " " + project);
    expect(() => resolveCodexHome()).toThrow("CODEX_HOME");
  });

  it("keeps a relative profile anchored to CAM when extracting in another directory", async () => {
    vi.stubEnv("CODEX_HOME", ".");
    const expected = await fs.realpath(process.cwd());
    const capture = processes.runCommandCapture;
    const probe = 'process.stdout.write(require("fs").realpathSync.native(process.env.CODEX_HOME))';
    const child = vi.spyOn(processes, "runCommandCapture").mockImplementation((_cmd, _args, cwd, env) =>
      capture(process.execPath, ["-e", probe], cwd, env)
    );
    try {
      await new CodexExtractor("fake-codex", "schema").extract({
        sessionId: "fixture", createdAt: "", cwd: project, rolloutPath: "fixture.jsonl",
        userMessages: [], agentMessages: [], toolCalls: []
      }, []);
      expect(child.mock.results[0]?.value).toMatchObject({ exitCode: 0, stdout: expected });
      expect(process.env.CODEX_HOME).toBe(".");
    } finally {
      child.mockRestore();
    }
  });

  it("leaves unset, empty and absolute child profiles unchanged", () => {
    for (const configured of [undefined, "", project]) {
      vi.stubEnv("CODEX_HOME", configured);
      expect(codexChildEnv().CODEX_HOME).toBe(configured);
    }
  });

  it("rejects missing and non-directory profiles without reading the default account", async () => {
    await writeProfile(defaultProfile, "first");
    for (const invalid of [path.join(home, "missing"), path.join(defaultProfile, "config.toml")]) {
      vi.stubEnv("CODEX_HOME", invalid);
      await expect(listRolloutFiles()).rejects.toThrow("CODEX_HOME");
      await expect(readCodexBaseInstructions()).rejects.toThrow("CODEX_HOME");
      await expect(inspectMcpDoctor({ cwd: project, host: "codex" })).rejects.toThrow("CODEX_HOME");
    }
  });
});
