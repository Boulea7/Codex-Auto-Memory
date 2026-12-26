import type {
  AppConfig,
  MemoryConflictCandidate,
  MemoryOperationRejectionReason,
  MemoryScope,
  RejectedMemoryOperationSummary,
  SessionContinuityAuditTrigger,
  SessionContinuityConfidence,
  SessionContinuityEvidenceCounts,
  SessionContinuityFallbackReason,
  SessionContinuityWriteMode
} from "../types.js";

export function isMemoryScope(value: unknown): value is MemoryScope {
  return value === "global" || value === "project" || value === "project-local";
}

export function isExtractorMode(value: unknown): value is AppConfig["extractorMode"] {
  return value === "codex" || value === "heuristic";
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function isMemoryConflictCandidate(value: unknown): value is MemoryConflictCandidate {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    isMemoryScope(candidate.scope) &&
    typeof candidate.topic === "string" &&
    typeof candidate.candidateSummary === "string" &&
    isStringArray(candidate.conflictsWith) &&
    (candidate.source === "within-rollout" || candidate.source === "existing-memory") &&
    candidate.resolution === "suppressed"
  );
}

function isMemoryOperationRejectionReason(
  value: unknown
): value is MemoryOperationRejectionReason {
  return (
    value === "unknown-topic" ||
    value === "sensitive" ||
    value === "volatile" ||
    value === "empty-summary" ||
    value === "operation-cap"
  );
}

// Older audit logs can contain this reason. It no longer counts as a rejection.
function isStoredReason(value: unknown): boolean {
  return isMemoryOperationRejectionReason(value) || value === "detail-truncated";
}

export function isRejectedReasonCounts(
  value: unknown
): value is Partial<Record<MemoryOperationRejectionReason, number>> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  return Object.entries(value).every(
    ([key, count]) => isStoredReason(key) && typeof count === "number" && count >= 0
  );
}

export function isStoredRejection(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object") {
    return false;
  }

  const summary = value as Record<string, unknown>;
  return (
    (summary.action === "upsert" ||
      summary.action === "delete" ||
      summary.action === "archive") &&
    isMemoryScope(summary.scope) &&
    typeof summary.topic === "string" &&
    typeof summary.id === "string" &&
    isStoredReason(summary.reason)
  );
}

export function isCurrentRejection(value: unknown): value is RejectedMemoryOperationSummary {
  return isStoredRejection(value) && isMemoryOperationRejectionReason(value.reason);
}

export function currentReasonCounts(counts: Partial<Record<MemoryOperationRejectionReason, number>>) {
  return Object.fromEntries(
    Object.entries(counts).filter(([reason]) => isMemoryOperationRejectionReason(reason))
  );
}

export function isContinuityTrigger(
  value: unknown
): value is SessionContinuityAuditTrigger | undefined {
  return (
    value === undefined ||
    value === "manual-save" ||
    value === "manual-refresh" ||
    value === "wrapper-auto-save"
  );
}

export function isWriteMode(value: unknown): value is SessionContinuityWriteMode | undefined {
  return value === undefined || value === "merge" || value === "replace";
}

export function isContinuityConfidence(value: unknown): value is SessionContinuityConfidence {
  return value === "high" || value === "medium" || value === "low";
}

export function isEvidenceCounts(value: unknown): value is SessionContinuityEvidenceCounts {
  if (!value || typeof value !== "object") {
    return false;
  }

  const counts = value as Record<string, unknown>;
  return (
    typeof counts.successfulCommands === "number" &&
    typeof counts.failedCommands === "number" &&
    typeof counts.fileWrites === "number" &&
    typeof counts.nextSteps === "number" &&
    typeof counts.untried === "number"
  );
}

export function isContinuityFallbackReason(
  value: unknown
): value is SessionContinuityFallbackReason | undefined {
  return (
    value === undefined ||
    value === "codex-command-failed" ||
    value === "invalid-json" ||
    value === "invalid-structure" ||
    value === "low-signal" ||
    value === "configured-heuristic"
  );
}
