import type { RolloutTranscriptMessage } from "../types.js";

type Fields = Record<string, unknown>;

function isRecord(value: unknown): value is Fields {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function parseRolloutLine(line: string): { type: string; payload: Fields } | null {
  try {
    const value: unknown = JSON.parse(line);
    if (isRecord(value) && typeof value.type === "string" && isRecord(value.payload)) {
      return { type: value.type, payload: value.payload };
    }
  } catch {
    // A malformed or partially written line does not invalidate the rest of the rollout.
  }
  return null;
}

function textParts(content: unknown, type: string): string[] {
  if (!Array.isArray(content)) return [];
  return content
    .filter((part): part is Fields => isRecord(part) && part.type === type)
    .map((part) => part.text)
    .filter((text): text is string => typeof text === "string");
}

export function readToolOutput(output: unknown): string {
  if (typeof output === "string") return output;
  return textParts(output, "input_text").filter((text) => text.trim()).join("\n");
}

function isRestricted(message: Fields): boolean {
  const moderation = message.moderation;
  return moderation != null &&
    (!isRecord(moderation) || moderation.moderated !== false || moderation.display != null);
}

// Legacy and paginated rollouts store different events for the same visible messages.
// Pair representations only inside an explicit turn. Repeated text alone is not an ID.
export class RolloutMessages {
  private readonly transcript: RolloutTranscriptMessage[] = [];
  private readonly boundaries: { messages: number; calls: number; turnId?: string }[] = [];
  private readonly removedTurns = new Set<string>();
  private rollbackFloor?: number;
  private rolledBack = false;
  private paginated = false;
  private turnId?: string;
  private readonly unmatched = new Map<string, number>();
  private readonly completed = new Set<string>();

  result() {
    if (this.rolledBack && this.boundaries.length === 0) return null;
    const userMessages: string[] = [];
    const agentMessages: string[] = [];
    for (const { role, message } of this.transcript) {
      (role === "user" ? userMessages : agentMessages).push(message);
    }
    return {
      userMessages,
      agentMessages,
      ...(this.paginated ? { orderedMessages: this.transcript } : {})
    };
  }

  // Context replacement and agent deliveries can change which inputs count as turns.
  // We cannot reconstruct their hidden history from visible message events alone.
  markAmbiguousBoundary(): void {
    this.rollbackFloor = this.boundaries.length;
  }

  get currentTurnId(): string | undefined {
    return this.turnId;
  }

  isRemovedTurn(turnId: unknown): boolean {
    return typeof turnId === "string" && this.removedTurns.has(turnId);
  }

  rollback(count: unknown, calls: number): number | null {
    if (typeof count !== "number" || !Number.isInteger(count) || count < 0 || count > 0xffffffff) {
      return null;
    }
    if (count === 0) return calls;
    const index = this.boundaries.length - count;
    if (this.rollbackFloor !== undefined && index < this.rollbackFloor) return null;
    const boundary = this.boundaries[Math.max(0, index)];
    if (!boundary) return null;
    this.rolledBack = true;
    this.resetTurn();
    while (this.boundaries.length > Math.max(0, index)) {
      const removed = this.boundaries.pop();
      if (removed?.turnId) this.removedTurns.add(removed.turnId);
    }
    this.transcript.length = boundary.messages;
    return boundary.calls;
  }

  private resetTurn(turnId?: string): void {
    this.turnId = turnId;
    this.unmatched.clear();
    this.completed.clear();
  }

  add(event: Fields, threadId: string, calls: number): void {
    if (this.isRemovedTurn(event.turn_id)) return;
    switch (event.type) {
      case "task_started":
      case "turn_started":
        this.resetTurn(typeof event.turn_id === "string" ? event.turn_id : undefined);
        return;
      case "task_complete":
      case "turn_complete":
      case "turn_aborted":
        if (!event.turn_id || event.turn_id === this.turnId) this.resetTurn();
        return;
      case "user_message":
      case "agent_message":
        if (typeof event.message === "string" && !isRestricted(event)) {
          this.append(event.type === "user_message", event.message, calls);
        } else if (event.type === "user_message") {
          this.markAmbiguousBoundary();
        }
        return;
      case "item_completed":
        break;
      default:
        return;
    }

    const item = event.item;
    if (
      !threadId || event.thread_id !== threadId || !isRecord(item) ||
      (item.type !== "UserMessage" && item.type !== "AgentMessage")
    ) {
      return;
    }

    const user = item.type === "UserMessage";
    if (
      typeof event.turn_id !== "string" || !event.turn_id ||
      typeof item.id !== "string" || !item.id || isRestricted(item)
    ) {
      if (user) this.markAmbiguousBoundary();
      return;
    }
    const raw = textParts(item.content, user ? "text" : "Text").join("");
    const text = user ? raw : raw.replace(/<oai-mem-citation>[\s\S]*?(?:<\/oai-mem-citation>|$)/gu, "");
    if (!text) {
      if (user) this.markAmbiguousBoundary();
      return;
    }
    if (this.turnId === event.turn_id) {
      if (this.completed.has(item.id)) return;
      this.completed.add(item.id);
    } else if (this.turnId) {
      this.markAmbiguousBoundary();
    }
    this.paginated = true;
    this.append(user, text, calls, event.turn_id);
  }

  private append(user: boolean, text: string, calls: number, completedTurn?: string): void {
    const role = user ? "user" : "agent";
    if (this.turnId && (!completedTurn || this.turnId === completedTurn)) {
      const key = role + ":" + text;
      const balance = this.unmatched.get(key) ?? 0;
      // Positive counts are unpaired legacy messages, negative counts are completed items.
      this.unmatched.set(key, balance + (completedTurn ? -1 : 1));
      if (completedTurn ? balance > 0 : balance < 0) return;
    }
    if (user) {
      this.boundaries.push({ messages: this.transcript.length, calls, turnId: completedTurn ?? this.turnId });
    }
    this.transcript.push({ role, message: text });
  }
}
