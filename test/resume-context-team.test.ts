import { writeFileSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import * as dream from "../src/lib/domain/dream-sidecar.js";
import { buildMemoryQuerySurfacing, buildSessionResumeContext } from "../src/lib/domain/resume-context.js";
import { createEmptySessionContinuityState } from "../src/lib/domain/session-continuity.js";
import { rebuildTeamMemoryIndex } from "../src/lib/domain/team-memory.js";
import { buildRuntimeContext } from "../src/lib/runtime/runtime-context.js";
import * as files from "../src/lib/util/fs.js";
import { cleanupTempDirs, createTempDir } from "./helpers/session-test-support.js";

const tempDirs: string[] = [];

afterEach(async () => {
  vi.restoreAllMocks();
  await cleanupTempDirs(tempDirs);
});

async function setup(goal: string, dreamSidecarAutoBuild = false) {
  const repo = await createTempDir(tempDirs, "cam-team-query-");
  const runtime = await buildRuntimeContext(repo, {
    dreamSidecarEnabled: false,
    dreamSidecarAutoBuild,
    autoMemoryDirectory: await createTempDir(tempDirs, "cam-team-query-memory-")
  });
  const { projectId, worktreeId } = runtime.project;
  vi.spyOn(runtime.sessionContinuityStore, "readMergedState").mockResolvedValue({
    ...createEmptySessionContinuityState("project", projectId, worktreeId),
    goal
  });
  await fs.writeFile(path.join(repo, "TEAM_MEMORY.md"), "# Team Memory\n");
  await fs.mkdir(path.join(repo, "team-memory"));
  await fs.writeFile(path.join(repo, "team-memory", "workflow.md"), [
    "# Workflow",
    "## lint",
    '<!-- cam:team-entry {"id":"lint","scopeHint":"project"} -->',
    "Summary: Run lint.",
    "Details:",
    "- Use pnpm.",
    ""
  ].join("\n"));
  const { summary } = await rebuildTeamMemoryIndex(runtime.project, runtime.loadedConfig.config);
  if (!summary.indexPath) throw new Error("Team index missing");
  return { runtime, indexPath: summary.indexPath };
}

it("rejects a team index that goes stale between resume matching and the user query", async () => {
  const { runtime } = await setup("lint");
  const filter = dream.filterDreamRelevantRefs;
  vi.spyOn(dream, "filterDreamRelevantRefs").mockImplementationOnce((refs, query) => {
    writeFileSync(path.join(runtime.project.projectRoot, "team-memory", "new.md"), "# New");
    return filter(refs, query);
  });
  expect((await buildMemoryQuerySurfacing(runtime, "lint")).suggestedTeamEntries).toEqual([]);

  await rebuildTeamMemoryIndex(runtime.project, runtime.loadedConfig.config);
  expect((await buildMemoryQuerySurfacing(runtime, "中文")).suggestedTeamEntries).toEqual([
    expect.objectContaining({ key: "team:workflow:lint", matchedQuery: "中文" })
  ]);
});

it("only rebuilds a missing team index on eligible startup when Dream is disabled", async () => {
  const { runtime, indexPath } = await setup("lint", true);
  await fs.rename(indexPath, `${indexPath}.old`);
  expect((await buildMemoryQuerySurfacing(runtime, "lint")).suggestedTeamEntries).toEqual([]);
  expect(await files.fileExists(indexPath)).toBe(false);

  const { resumeContext } = await buildSessionResumeContext(runtime, {
    allowDreamAutoBuild: true
  });
  expect(resumeContext.suggestedTeamEntries?.[0]?.key).toBe("team:workflow:lint");
  expect(await files.fileExists(indexPath)).toBe(true);
  expect((await buildMemoryQuerySurfacing(runtime, "lint")).suggestedTeamEntries).toHaveLength(1);
});
