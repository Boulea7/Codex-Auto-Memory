import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { resolveCodexHome } from "../util/codex-home.js";
import type { ProjectContext, RolloutEvidence, RolloutMeta, RolloutToolCall } from "../types.js";
import { parseRolloutLine, readToolOutput, RolloutMessages } from "./rollout-messages.js";

interface ParsedSessionMeta {
  sessionId: string;
  createdAt: string;
  cwd: string;
  isSubagent: boolean;
  forkedFromSessionId?: string;
}

interface RolloutMetaWithMtime {
  meta: RolloutMeta;
  mtimeMs: number;
}

async function* readRolloutLines(filePath: string): AsyncGenerator<string> {
  const input = createReadStream(filePath, { encoding: "utf8" });
  let pending = "";
  try {
    for await (const chunk of input) {
      const lines = chunk.split("\n");
      const tail = lines.pop() ?? "";
      for (const line of lines) {
        const complete = pending + line;
        pending = "";
        const trimmed = complete.trim();
        if (trimmed) {
          yield trimmed;
        }
      }
      pending += tail;
    }
    const trimmed = pending.trim();
    if (trimmed) {
      yield trimmed;
    }
  } finally {
    input.destroy();
  }
}

async function normalizeFsPath(input: string): Promise<string> {
  try {
    return await fs.realpath(input);
  } catch {
    return path.resolve(input);
  }
}

async function collectRolloutFiles(rootDir: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(rootDir, { withFileTypes: true });
    const files: string[] = [];
    for (const entry of entries) {
      const fullPath = path.join(rootDir, entry.name);
      if (entry.isDirectory()) {
        files.push(...(await collectRolloutFiles(fullPath)));
      } else if (entry.isFile() && entry.name.startsWith("rollout-") && entry.name.endsWith(".jsonl")) {
        files.push(fullPath);
      }
    }
    return files;
  } catch {
    return [];
  }
}

export async function listRolloutFiles(): Promise<string[]> {
  const sessionsDir = process.env.CAM_CODEX_SESSIONS_DIR
    ? path.resolve(process.env.CAM_CODEX_SESSIONS_DIR)
    : path.join(resolveCodexHome(), "sessions");
  return (await collectRolloutFiles(sessionsDir)).sort((left, right) => left.localeCompare(right));
}

function parseTimestamp(value: string): number {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeComparisonPath(input: string): string {
  const resolved = path.resolve(input);
  const trimmed =
    resolved.length > 1 ? resolved.replace(new RegExp(`${escapePathSep()}+$`, "u"), "") : resolved;
  return isCaseInsensitiveFs() ? trimmed.toLowerCase() : trimmed;
}

function escapePathSep(): string {
  return path.sep.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isCaseInsensitiveFs(): boolean {
  return process.platform === "win32" || process.platform === "darwin";
}

// Reads a scalar field from session_meta payload, supporting both flat and nested (payload.meta) formats.
function sessionMetaValue(
  payload: Record<string, unknown>,
  key: "id" | "cwd" | "timestamp"
): string {
  const nestedRecord = sessionMetaRecord(payload);
  return String(payload[key] ?? nestedRecord?.[key] ?? "");
}

function sessionMetaRecord(
  payload: Record<string, unknown>
): Record<string, unknown> | undefined {
  const nested = payload.meta;
  return nested && typeof nested === "object" ? (nested as Record<string, unknown>) : undefined;
}

function isNonRootSource(source: unknown, threadSource: unknown): boolean {
  return (
    (source !== null && typeof source === "object" && ("subagent" in source || "internal" in source)) ||
    threadSource === "subagent" ||
    threadSource === "guardian_review" ||
    threadSource === "memory_consolidation"
  );
}

function parseSessionMeta(payload: Record<string, unknown>): ParsedSessionMeta | null {
  const sessionId = sessionMetaValue(payload, "id");
  const createdAt = sessionMetaValue(payload, "timestamp");
  const cwd = sessionMetaValue(payload, "cwd");
  if (!sessionId || !createdAt || !cwd) {
    return null;
  }

  const nestedRecord = sessionMetaRecord(payload);
  const forkedFromValue =
    payload.forked_from_id ?? nestedRecord?.forked_from_id;
  const sourceValue = payload.source ?? nestedRecord?.source;
  const threadSource = payload.thread_source ?? nestedRecord?.thread_source;
  const forkedFromSessionId =
    typeof forkedFromValue === "string" && forkedFromValue.length > 0
      ? forkedFromValue
      : undefined;

  return {
    sessionId,
    createdAt,
    cwd,
    isSubagent: Boolean(forkedFromSessionId) || isNonRootSource(sourceValue, threadSource),
    forkedFromSessionId
  };
}

function isPrimaryRolloutMeta(meta: RolloutMeta): boolean {
  return meta.provenanceKind === "primary";
}

export function isPrimaryRolloutEvidence(
  evidence: Pick<RolloutEvidence, "provenanceKind" | "isSubagent">
): boolean {
  return evidence.provenanceKind === "primary" && evidence.isSubagent !== true;
}

async function attachRolloutMtime(metas: RolloutMeta[]): Promise<RolloutMetaWithMtime[]> {
  return Promise.all(
    metas.map(async (meta) => ({
      meta,
      mtimeMs: (await fs.stat(meta.rolloutPath)).mtimeMs
    }))
  );
}

function compareByCreatedAtThenMtime(
  left: RolloutMetaWithMtime,
  right: RolloutMetaWithMtime
): number {
  if (left.meta.createdAtMs !== right.meta.createdAtMs) {
    return left.meta.createdAtMs - right.meta.createdAtMs;
  }

  if (left.mtimeMs !== right.mtimeMs) {
    return left.mtimeMs - right.mtimeMs;
  }

  return left.meta.rolloutPath.localeCompare(right.meta.rolloutPath);
}

function compareByMtimeThenPath(left: RolloutMetaWithMtime, right: RolloutMetaWithMtime): number {
  if (left.mtimeMs !== right.mtimeMs) {
    return left.mtimeMs - right.mtimeMs;
  }

  return left.meta.rolloutPath.localeCompare(right.meta.rolloutPath);
}

async function sortRolloutsByCreatedAtThenMtime(metas: RolloutMeta[]): Promise<RolloutMeta[]> {
  return (await attachRolloutMtime(metas))
    .sort(compareByCreatedAtThenMtime)
    .map((item) => item.meta);
}

async function sortRolloutsByMtimeThenPath(metas: RolloutMeta[]): Promise<RolloutMeta[]> {
  return (await attachRolloutMtime(metas))
    .sort(compareByMtimeThenPath)
    .map((item) => item.meta);
}

export async function readRolloutMeta(filePath: string): Promise<RolloutMeta | null> {
  for await (const line of readRolloutLines(filePath)) {
    const item = parseRolloutLine(line);
    if (!item) continue;
    const { payload } = item;
    if (item.type !== "session_meta") {
      continue;
    }

    const parsedMeta = parseSessionMeta(payload);
    if (!parsedMeta) {
      continue;
    }

    return {
      sessionId: parsedMeta.sessionId,
      createdAt: parsedMeta.createdAt,
      createdAtMs: parseTimestamp(parsedMeta.createdAt),
      cwd: await normalizeFsPath(parsedMeta.cwd),
      rolloutPath: filePath,
      provenanceKind: parsedMeta.isSubagent ? "subagent" : "primary",
      isSubagent: parsedMeta.isSubagent,
      forkedFromSessionId: parsedMeta.forkedFromSessionId
    };
  }

  return null;
}

export async function findRelevantRollouts(
  project: ProjectContext,
  before: string[],
  startedAtMs: number,
  endedAtMs: number
): Promise<string[]> {
  const after = await listRolloutFiles();
  const beforeSet = new Set(before);
  const additions = after.filter((filePath) => !beforeSet.has(filePath));

  const readMetas = async (files: string[]): Promise<RolloutMeta[]> =>
    (
      await Promise.all(
        files.map(async (filePath) => ({
          filePath,
          meta: await readRolloutMeta(filePath)
        }))
      )
    )
      .filter(
        (item): item is { filePath: string; meta: RolloutMeta } =>
          item.meta !== null && matchesProjectContext(item.meta, project)
      )
      .map((item) => item.meta);

  const additionMetas = await readMetas(additions);
  if (additionMetas.length > 0) {
    return (await sortRolloutsByCreatedAtThenMtime(additionMetas)).map((meta) => meta.rolloutPath);
  }

  const metas = await readMetas(after);

  const windowStart = startedAtMs - 5_000;
  const windowEnd = endedAtMs + 5_000;
  const inWindow = metas
    .filter((meta) => meta.createdAtMs >= windowStart && meta.createdAtMs <= windowEnd);

  if (inWindow.length > 0) {
    return (await sortRolloutsByCreatedAtThenMtime(inWindow)).map((meta) => meta.rolloutPath);
  }

  const recentMtimeMatches = (await attachRolloutMtime(metas))
    .filter((item) => item.mtimeMs >= windowStart && item.mtimeMs <= windowEnd)
    .sort(compareByMtimeThenPath)
    .map((item) => item.meta.rolloutPath);

  return recentMtimeMatches;
}

export async function selectLatestPrimaryRolloutFromCandidates(
  candidates: string[]
): Promise<string | null> {
  const orderedPrimaryCandidates = await sortRolloutsByCreatedAtThenMtime(
    (
    await Promise.all(
      candidates.map(async (candidate) => ({
        candidate,
        meta: await readRolloutMeta(candidate)
      }))
    )
  )
    .filter(
      (item): item is { candidate: string; meta: RolloutMeta } =>
        item.meta !== null && isPrimaryRolloutMeta(item.meta)
    )
    .map((item) => item.meta)
  );

  return orderedPrimaryCandidates.at(-1)?.rolloutPath ?? null;
}

export async function findLatestProjectRollout(
  project: ProjectContext
): Promise<string | null> {
  const files = await listRolloutFiles();
  const metas = (
    await Promise.all(
      files.map(async (filePath) => ({
        filePath,
        meta: await readRolloutMeta(filePath)
      }))
    )
  )
    .filter(
      (item): item is { filePath: string; meta: RolloutMeta } =>
        item.meta !== null &&
        matchesProjectContext(item.meta, project) &&
        isPrimaryRolloutMeta(item.meta)
    )
    .map((item) => item.meta)
  const sorted = await sortRolloutsByCreatedAtThenMtime(metas);

  return sorted.at(-1)?.rolloutPath ?? null;
}

export async function parseRolloutEvidence(filePath: string): Promise<RolloutEvidence | null> {
  type Pending = { remaining: number; call?: RolloutToolCall };
  const pendingCalls = new Map<string, Map<string | undefined, Pending>>();
  const callTurns = new WeakMap<RolloutToolCall, string>();
  const requireTurn = new Set<string>();
  const toolCalls: RolloutToolCall[] = [];
  const messages = new RolloutMessages();
  let sessionId = "";
  let createdAt = "";
  let cwd = "";
  let isSubagent = false;
  let forkedFromSessionId: string | undefined;
  let seenPrimaryMeta = false;

  for await (const line of readRolloutLines(filePath)) {
    const item = parseRolloutLine(line);
    if (!item) continue;
    const { payload } = item;
    if (item.type === "session_meta") {
      if (seenPrimaryMeta) {
        continue;
      }

      const parsedMeta = parseSessionMeta(payload);
      if (!parsedMeta) {
        continue;
      }

      sessionId = parsedMeta.sessionId;
      createdAt = parsedMeta.createdAt;
      cwd = await normalizeFsPath(parsedMeta.cwd);
      isSubagent = parsedMeta.isSubagent;
      forkedFromSessionId = parsedMeta.forkedFromSessionId;
      seenPrimaryMeta = true;
      continue;
    }

    if (item.type === "event_msg") {
      if (payload.type === "thread_rolled_back") {
        const keep = messages.rollback(payload.num_turns, toolCalls.length);
        if (keep === null) return null;
        while (toolCalls.length > keep) {
          const removed = toolCalls.pop();
          if (!removed?.callId) continue;
          const turns = pendingCalls.get(removed.callId);
          if (!turns) continue;
          turns.delete(callTurns.get(removed));
          if (turns.size === 0) {
            pendingCalls.delete(removed.callId);
            requireTurn.delete(removed.callId);
          } else {
            requireTurn.add(removed.callId);
          }
        }
      } else {
        messages.add(payload, sessionId, toolCalls.length);
      }
      continue;
    }

    if (
      item.type === "compacted" ||
      item.type === "inter_agent_communication" ||
      item.type === "inter_agent_communication_metadata" ||
      (item.type === "response_item" && payload.type === "agent_message")
    ) {
      messages.markAmbiguousBoundary();
      continue;
    }

    if (item.type !== "response_item") continue;
    const metadata = payload.internal_chat_message_metadata_passthrough;
    const turnId = metadata && typeof metadata === "object" && "turn_id" in metadata &&
      typeof metadata.turn_id === "string" ? metadata.turn_id : undefined;
    if (messages.isRemovedTurn(turnId)) continue;
    const callId = typeof payload.call_id === "string" ? payload.call_id : undefined;
    if (payload.type === "function_call") {
      const call = {
        callId,
        name: String(payload.name ?? ""),
        arguments: String(payload.arguments ?? ""),
        output: callId ? "" : undefined
      };
      toolCalls.push(call);
      if (!callId) continue;
      const owner = turnId ?? messages.currentTurnId;
      if (owner) callTurns.set(call, owner);
      const turns = pendingCalls.get(callId) ?? new Map<string | undefined, Pending>();
      const pending = turns.get(owner);
      // Overlapping calls in one turn have no reliable output identity.
      // Consume their results without pairing them, then allow reuse.
      turns.set(owner, pending ? { remaining: pending.remaining + 1 } : { remaining: 1, call });
      if (turns.size > 1) requireTurn.add(callId);
      pendingCalls.set(callId, turns);
    } else if (payload.type === "function_call_output" && callId) {
      const turns = pendingCalls.get(callId);
      if (!turns) continue;
      // Only an explicit turn can disambiguate an older unfinished call.
      if (!turnId && requireTurn.has(callId)) continue;
      const owner = !requireTurn.has(callId) && turns.has(undefined)
        ? undefined
        : turnId ?? turns.keys().next().value;
      const pending = turns.get(owner);
      if (!pending) continue;
      if (pending.call) pending.call.output = readToolOutput(payload.output);
      if (--pending.remaining === 0) turns.delete(owner);
      if (!turns.size) {
        pendingCalls.delete(callId);
        requireTurn.delete(callId);
      }
    }
  }

  const transcript = messages.result();
  if (!sessionId || !cwd || !transcript) {
    return null;
  }

  return {
    sessionId,
    createdAt,
    cwd,
    ...transcript,
    toolCalls,
    rolloutPath: filePath,
    provenanceKind: isSubagent ? "subagent" : "primary",
    isSubagent,
    forkedFromSessionId
  };
}

export function matchesProjectContext(
  evidence: Pick<RolloutEvidence, "cwd"> | Pick<RolloutMeta, "cwd">,
  project: ProjectContext
): boolean {
  const normalizedEvidence = normalizeComparisonPath(evidence.cwd);
  const normalizedProjectRoot = normalizeComparisonPath(project.projectRoot);
  const childPrefix =
    normalizedProjectRoot === path.sep
      ? normalizedProjectRoot
      : `${normalizedProjectRoot}${isCaseInsensitiveFs() ? path.sep.toLowerCase() : path.sep}`;

  return (
    normalizedEvidence === normalizedProjectRoot ||
    normalizedEvidence.startsWith(childPrefix)
  );
}
