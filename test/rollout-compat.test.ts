import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { buildRuntimeContext } from "../src/lib/runtime/runtime-context.js";
import { buildDreamSnapshot, ensureDreamSidecarFresh } from "../src/lib/domain/dream-sidecar.js";
import { runSync } from "../src/lib/commands/sync.js";
import {
  isPrimaryRolloutEvidence,
  parseRolloutEvidence,
  readRolloutMeta,
  selectLatestPrimaryRolloutFromCandidates
} from "../src/lib/domain/rollout.js";

// Codex 0.179 and 0.180 persist snake_case events but PascalCase TurnItems.
// See codex-rs/rollout/src/policy.rs and codex-rs/protocol/src/items.rs.
const thread = "0199a213-81c0-7800-8aa1-bbab2a035a53";
const other = "0199a213-81c0-7800-8aa1-bbab2a035a54";
const timestamp = "2026-12-25T00:00:00.000Z";
const dirs: string[] = [];

function event(type: string, fields = {}) {
  return { type: "event_msg", payload: { type, ...fields } };
}

function completed(turn_id: string, item: object, thread_id = thread) {
  return event("item_completed", { thread_id, turn_id, item, completed_at_ms: Date.parse(timestamp) });
}

function user(id: string, text: string) {
  return { type: "UserMessage", id, content: [{ type: "text", text }] };
}

async function fixture(lines: object[], overrides = {}) {
  const cwd = await fs.mkdtemp(path.join(os.tmpdir(), "cam-wire-"));
  dirs.push(cwd);
  const file = path.join(cwd, "rollout-fixture.jsonl");
  const meta = {
    type: "session_meta",
    payload: {
      id: thread, session_id: thread, cwd, timestamp, source: "cli", history_mode: "paginated",
      cli_version: "0.180.0", originator: "codex_cli_rs", ...overrides
    }
  };
  const rows = [meta, ...lines].map((line, ordinal) => JSON.stringify({ timestamp, ordinal, ...line }));
  await fs.writeFile(file, ["null", "[]", "{", '{"payload":null}', ...rows].join("\r\n"));
  return file;
}

async function isolateProject(file: string, dream = false) {
  const cwd = path.dirname(file);
  vi.stubEnv("HOME", cwd);
  vi.stubEnv("USERPROFILE", cwd);
  vi.stubEnv("CAM_CODEX_SESSIONS_DIR", cwd);
  vi.stubEnv("CAM_MANAGED_CONFIG", path.join(cwd, "managed.json"));
  await fs.writeFile(path.join(cwd, ".codex-auto-memory.local.json"), JSON.stringify({
    extractorMode: "heuristic", autoMemoryDirectory: path.join(cwd, "memory"),
    dreamSidecarEnabled: dream, dreamSidecarAutoBuild: dream
  }));
  return cwd;
}

afterEach(async () => {
  vi.unstubAllEnvs();
  for (const dir of dirs.splice(0)) await fs.rm(dir, { recursive: true, force: true });
});

it("reads visible paginated text in wire order and ignores unrelated or private content", async () => {
  const file = await fixture([
    event("task_started", { turn_id: "a" }),
    completed("a", { id: "u", type: "UserMessage", content: [
      { type: "text", text: "Use " },
      { type: "image", image_url: "hidden" },
      { type: "text", text: "pnpm", text_elements: [] }
    ] }),
    completed("a", user("elsewhere", "hidden"), other),
    completed("a", { type: "Reasoning", id: "r", raw_content: ["hidden"] }),
    completed("a", { type: "HookPrompt", id: "h", content: [{ type: "text", text: "hidden" }] }),
    completed("a", { type: "AgentMessage", id: "m", moderation: { moderated: true },
      content: [{ type: "Text", text: "hidden" }] }),
    completed("a", { type: "AgentMessage", id: "v", phase: "final_answer",
      content: [{ type: "Text", text: "Done<oai-mem-citation>hidden" }, { type: "Text", text: "</oai-mem-citation>." }] }),
    { type: "response_item", payload: { type: "message", role: "user",
      content: [{ type: "input_text", text: "hidden" }] } },
    { type: "compacted", payload: { message: "hidden", replacement_history: [user("h", "hidden")] } },
    event("task_complete", { turn_id: "a", last_agent_message: "Done." })
  ]);
  expect(await readRolloutMeta(file)).toMatchObject({ sessionId: thread, createdAt: timestamp });
  const evidence = await parseRolloutEvidence(file);
  expect(evidence).toMatchObject({
    userMessages: ["Use pnpm"],
    agentMessages: ["Done."],
    orderedMessages: [{ role: "user", message: "Use pnpm" }, { role: "agent", message: "Done." }]
  });
  expect(JSON.stringify(evidence)).not.toContain("hidden");
});

it("pairs dual writes within turns without dropping separate repetitions or older turns", async () => {
  const legacy = event("user_message", { message: "again" });
  const file = await fixture([
    legacy, legacy,
    event("task_started", { turn_id: "a" }),
    legacy, completed("a", user("u1", "again")), completed("a", user("u1", "again")),
    completed("a", user("u2", "again")), legacy,
    event("task_complete", { turn_id: "a" }),
    event("turn_started", { turn_id: "b" }),
    completed("b", user("u1", "again")),
    event("turn_aborted", { turn_id: "b" }),
    legacy
  ]);
  expect((await parseRolloutEvidence(file))?.userMessages).toEqual(Array(6).fill("again"));
});

it("joins only plaintext function output segments and omits encrypted and media fields", async () => {
  const file = await fixture([
    { type: "response_item", payload: {
      type: "function_call", name: "exec_command", call_id: "c", arguments: '{"cmd":"pnpm test"}',
      encrypted_content: "hidden", encrypted_function_args: ["hidden"]
    } },
    { type: "response_item", payload: {
      type: "function_call_output", call_id: "c", output: [
        { type: "input_text", text: "Process exited with code 1" },
        { type: "encrypted_content", encrypted_content: "hidden" },
        { type: "input_image", image_url: "hidden" },
        { type: "input_text", text: " " }, null,
        { type: "input_text", text: "failed" }
      ]
    } }
  ]);
  const evidence = await parseRolloutEvidence(file);
  expect(evidence?.toolCalls[0]?.output).toBe("Process exited with code 1\nfailed");
  expect(JSON.stringify(evidence)).not.toContain("hidden");
});

it.each([
  { source: { internal: "guardian" } },
  { source: { internal: "memory_consolidation" } },
  { thread_source: "subagent" },
  { thread_source: "guardian_review" },
  { thread_source: "memory_consolidation" }
])("excludes non-root source %j from automatic selection but preserves explicit reads", async (source) => {
  const file = await fixture([completed("a", user("u", "review"))], { session_id: other, ...source });
  expect(await selectLatestPrimaryRolloutFromCandidates([file])).toBeNull();
  const evidence = await parseRolloutEvidence(file);
  expect(evidence).toMatchObject({ sessionId: thread, userMessages: ["review"] });
  expect(isPrimaryRolloutEvidence(evidence!)).toBe(false);
});

it("rolls back user inputs with their tools, ignoring empty aborted tasks and retaining later turns", async () => {
  const file = await fixture([
    event("user_message", { message: "keep" }),
    event("agent_message", { message: "ok" }),
    { type: "response_item", payload: {
      type: "function_call", name: "exec_command", arguments: "keep", call_id: "cmd"
    } },
    { type: "response_item", payload: {
      type: "function_call_output", output: "kept output", call_id: "cmd"
    } },
    event("task_started", { turn_id: "a" }),
    completed("a", user("u1", "withdrawn")),
    event("user_message", { message: "withdrawn" }),
    { type: "response_item", payload: {
      type: "function_call", name: "exec_command", arguments: "withdrawn", call_id: "cmd"
    } },
    { type: "response_item", payload: {
      type: "function_call_output", output: "withdrawn", call_id: "cmd"
    } },
    event("turn_aborted", { turn_id: "a" }),
    event("task_started", { turn_id: "b" }),
    event("turn_aborted", { turn_id: "b" }),
    event("user_message", { message: "withdrawn too" }),
    event("thread_rolled_back", { num_turns: 2 }),
    completed("a", { type: "AgentMessage", id: "late", content: [{ type: "Text", text: "withdrawn" }] }),
    { type: "response_item", payload: {
      type: "function_call_output", output: "late withdrawn", call_id: "cmd"
    } },
    { type: "response_item", payload: {
      type: "function_call", name: "exec_command", arguments: "late withdrawn", call_id: "late",
      internal_chat_message_metadata_passthrough: { turn_id: "a" }
    } },
    event("task_started", { turn_id: "c" }),
    completed("c", user("u2", "new"))
  ]);
  expect(await parseRolloutEvidence(file)).toMatchObject({
    userMessages: ["keep", "new"], agentMessages: ["ok"],
    toolCalls: [{ callId: "cmd", arguments: "keep", output: "kept output" }],
    orderedMessages: [
      { role: "user", message: "keep" },
      { role: "agent", message: "ok" },
      { role: "user", message: "new" }
    ]
  });
});

it("honors zero and oversized rollback counts without changing the legacy result shape", async () => {
  const file = await fixture([
    event("user_message", { message: "withdrawn" }),
    event("thread_rolled_back", { num_turns: 5 }),
    event("user_message", { message: "keep" }),
    event("thread_rolled_back", { num_turns: 0 })
  ], { history_mode: "legacy" });
  const evidence = await parseRolloutEvidence(file);
  expect(evidence?.userMessages).toEqual(["keep"]);
  expect(evidence).not.toHaveProperty("orderedMessages");
});

it("selects the newest matching metadata and skips ambiguous rollback without syncing older files", async () => {
  const file = await fixture([
    completed("a", user("u", "withdrawn")),
    { type: "compacted", payload: { message: "summary", replacement_history: [] } },
    event("thread_rolled_back", { num_turns: 1 })
  ]);
  const cwd = await isolateProject(file);
  const header = (directory: string) => JSON.stringify({
    type: "session_meta", payload: { id: other, cwd: directory, timestamp }
  });
  await fs.writeFile(path.join(cwd, "rollout-z.jsonl"), "null\n{}");
  await fs.writeFile(path.join(cwd, "rollout-y.jsonl"), header(path.dirname(cwd)));
  await fs.writeFile(path.join(cwd, "rollout-a.jsonl"), header(cwd));
  expect(await parseRolloutEvidence(file)).toBeNull();
  expect(await runSync({ cwd })).toBe(`Skipped ${file}; no rollout evidence could be parsed.`);
});

it("preserves snapshots but withholds stale startup refs after a fully withdrawn rollout", async () => {
  const file = await fixture([]);
  const cwd = await isolateProject(file, true);
  const runtime = await buildRuntimeContext(cwd);
  // An untouched empty session still has a valid identity and the original build behavior.
  expect((await parseRolloutEvidence(file))?.userMessages).toEqual([]);
  const previous = await ensureDreamSidecarFresh(runtime);
  const snapshot = previous.snapshots.project.latestPath!;
  const before = await fs.readFile(snapshot, "utf8");
  const withdrawn = path.join(cwd, "rollout-latest.jsonl");
  const rows = [
    { type: "session_meta", payload: { id: thread, cwd, timestamp: "2026-12-25T02:00:00.000Z" } },
    event("task_started", { turn_id: "a" }),
    completed("a", user("u", "withdrawn")),
    event("thread_rolled_back", { num_turns: 1 })
  ];
  await fs.writeFile(withdrawn, rows.map((row) => JSON.stringify(row)).join("\n"));
  expect(await parseRolloutEvidence(withdrawn)).toBeNull();
  const startup = await ensureDreamSidecarFresh(runtime);
  expect(startup.projectSnapshot).toBeNull();
  expect(startup.projectLocalSnapshot).toBeNull();
  await expect(buildDreamSnapshot({ runtime, rolloutPath: withdrawn })).rejects.toThrow(
    "Could not parse rollout evidence"
  );
  await expect(buildDreamSnapshot({ runtime, rolloutPath: withdrawn + ".missing" }))
    .rejects.toMatchObject({ code: "ENOENT" });
  expect(await fs.readFile(snapshot, "utf8")).toBe(before);
});

it("skips internal and child candidates only during automatic sync selection", async () => {
  const file = await fixture([]);
  const cwd = await isolateProject(file);
  for (const [name, source] of [
    ["y", { subagent: "review" }], ["z", { internal: "guardian" }]
  ] as const) {
    const candidate = path.join(cwd, `rollout-${name}.jsonl`);
    await fs.writeFile(candidate, JSON.stringify({
      type: "session_meta", payload: { id: other, cwd, timestamp, source }
    }));
    expect(await runSync({ cwd, rollout: candidate })).toBe(
      `Skipped ${candidate}; subagent rollout evidence is not eligible for durable sync.`
    );
  }
  expect(await runSync({ cwd })).toBe("No memory updates were generated for rollout-fixture.jsonl.");
});

function call(name: string) {
  return { type: "response_item", payload: {
    type: "function_call", call_id: "shared", name, arguments: "{}"
  } };
}

function output(text: string, turnId?: string) {
  return { type: "response_item", payload: {
    type: "function_call_output", call_id: "shared", output: text,
    internal_chat_message_metadata_passthrough: { turn_id: turnId }
  } };
}

it("omits overlapping results, accepts subsequent reuse and ignores stale outputs", async () => {
  const file = await fixture([
    event("task_started", { turn_id: "a" }), completed("a", user("u", "start")),
    call("A"), call("B"), output("B"), output("A"), call("C"), output("C"),
    event("task_complete", { turn_id: "a" }),
    event("task_started", { turn_id: "b" }), completed("b", user("u", "next")),
    call("D"), output("late", "a"), output("D"), output("duplicate")
  ]);
  expect((await parseRolloutEvidence(file))?.toolCalls.map(c => c.output)).toEqual(["", "", "C", "D"]);
});

it("rolls back the last input within a task without reviving an ambiguous tool binding", async () => {
  const file = await fixture([
    event("task_started", { turn_id: "a" }),
    completed("a", user("u", "first")), call("A"),
    completed("a", user("v", "second")), call("B"),
    event("thread_rolled_back", { num_turns: 1 }), output("ambiguous"),
    event("task_started", { turn_id: "b" }), completed("b", user("w", "next")),
    call("C"), output("late", "a"), output("C")
  ]);
  expect(await parseRolloutEvidence(file)).toMatchObject({
    userMessages: ["first", "next"],
    toolCalls: [{ name: "A", output: "" }, { name: "C", output: "C" }]
  });
});

it("uses explicit turn IDs after an aborted call with no output", async () => {
  const file = await fixture([
    event("task_started", { turn_id: "a" }), call("A"), event("turn_aborted", { turn_id: "a" }),
    event("task_started", { turn_id: "b" }), call("B"), output("unknown"), output("B", "b"),
    event("task_complete", { turn_id: "b" }),
    event("task_started", { turn_id: "c" }), call("C"), output("C", "c")
  ]);
  expect((await parseRolloutEvidence(file))?.toolCalls.map(c => c.output)).toEqual(["", "B", "C"]);
});

it("retains the earlier turn's explicit binding across a rollback of another turn", async () => {
  const file = await fixture([
    event("task_started", { turn_id: "a" }), completed("a", user("u", "keep")), call("A"),
    event("task_started", { turn_id: "b" }), completed("b", user("v", "remove")), call("B"),
    event("thread_rolled_back", { num_turns: 1 }),
    output("unknown"), output("removed", "b"), output("A", "a")
  ]);
  expect((await parseRolloutEvidence(file))?.toolCalls.map(c => c.output)).toEqual(["A"]);
});

it("preserves sequential legacy calls when only outputs carry turn IDs", async () => {
  const file = await fixture([call("A"), output("A", "a"), call("B"), output("B", "b")]);
  expect((await parseRolloutEvidence(file))?.toolCalls.map(c => c.output)).toEqual(["A", "B"]);
});
