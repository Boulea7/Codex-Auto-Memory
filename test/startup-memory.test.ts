import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { MemoryStore } from "../src/lib/domain/memory-store.js";
import { detectProjectContext } from "../src/lib/domain/project-context.js";
import { compileStartupMemory } from "../src/lib/domain/startup-memory.js";
import { makeAppConfig } from "./helpers/cam-test-fixtures.js";

it("checks unsafe topics by directory even when entry metadata names another scope", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "cam-startup-scope-"));
  try {
    const store = new MemoryStore(
      detectProjectContext(root),
      makeAppConfig({ autoMemoryDirectory: path.join(root, "memory") })
    );
    await store.ensureLayout();
    await store.remember("global", "workflow", "note", "Keep global guidance.", ["Detail."]);
    const globalTopic = await fs.readFile(store.getTopicFile("global", "workflow"), "utf8");
    await fs.writeFile(
      store.getTopicFile("project", "workflow"),
      "Manual preface.\n" + globalTopic.replace("Keep global guidance.", "Unsafe local guidance.")
    );

    const startup = await compileStartupMemory(store);
    expect(startup.text).not.toContain("Unsafe local guidance.");
    expect(startup.highlights).toMatchObject([
      { scope: "global", topic: "workflow", id: "note", summary: "Keep global guidance." }
    ]);
    expect(startup.topicFiles).toMatchObject([{ scope: "global", topic: "workflow" }]);
    expect(startup.omissions.filter((item) => item.reason === "unsafe-topic")).toMatchObject([
      { scope: "project", topic: "workflow", target: "highlight", id: "note" },
      { scope: "project", topic: "workflow", target: "topic-file" }
    ]);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});
