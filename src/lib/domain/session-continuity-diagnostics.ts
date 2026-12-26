import {
  isContinuityConfidence,
  isContinuityFallbackReason,
  isContinuityTrigger,
  isEvidenceCounts,
  isExtractorMode,
  isStringArray,
  isWriteMode
} from "./audit-record-fields.js";
import type {
  AppConfig,
  ContinuityRecoveryRecord,
  ProjectContext,
  SessionContinuityAuditEntry,
  SessionContinuityAuditTrigger,
  SessionContinuityConfidence,
  SessionContinuityDiagnostics,
  SessionContinuityFallbackReason,
  SessionContinuityScope,
  SessionContinuityWriteMode
} from "../types.js";

function describeFallbackReason(reason?: SessionContinuityDiagnostics["fallbackReason"]): string {
  switch (reason) {
    case "codex-command-failed":
      return "codex command failed";
    case "invalid-json":
      return "invalid json";
    case "invalid-structure":
      return "invalid structure";
    case "low-signal":
      return "low signal";
    case "configured-heuristic":
      return "configured heuristic";
    default:
      return "none";
  }
}

export function normalizeSessionContinuityWarnings(value: unknown): string[] {
  return isStringArray(value) ? value : [];
}

export function normalizeSessionContinuityConfidence(
  confidence: unknown,
  warnings: string[],
  fallbackReason?: SessionContinuityFallbackReason
): SessionContinuityConfidence {
  if (isContinuityConfidence(confidence)) {
    return confidence;
  }

  if (fallbackReason) {
    return "low";
  }

  return warnings.length > 0 ? "medium" : "high";
}

export function isSessionContinuityAuditEntry(value: unknown): value is SessionContinuityAuditEntry {
  if (!value || typeof value !== "object") {
    return false;
  }

  const entry = value as Record<string, unknown>;
  const warnings = normalizeSessionContinuityWarnings(entry.warnings);
  return (
    typeof entry.generatedAt === "string" &&
    typeof entry.projectId === "string" &&
    typeof entry.worktreeId === "string" &&
    isExtractorMode(entry.configuredExtractorMode) &&
    isContinuityTrigger(entry.trigger) &&
    isWriteMode(entry.writeMode) &&
    (entry.scope === "project" || entry.scope === "project-local" || entry.scope === "both") &&
    typeof entry.rolloutPath === "string" &&
    typeof entry.sourceSessionId === "string" &&
    isExtractorMode(entry.preferredPath) &&
    isExtractorMode(entry.actualPath) &&
    (entry.confidence === undefined || isContinuityConfidence(entry.confidence)) &&
    warnings.length === (Array.isArray(entry.warnings) ? entry.warnings.length : 0) &&
    isContinuityFallbackReason(entry.fallbackReason) &&
    (entry.codexExitCode === undefined || typeof entry.codexExitCode === "number") &&
    isEvidenceCounts(entry.evidenceCounts) &&
    isStringArray(entry.writtenPaths)
  );
}

export function formatSessionContinuityDiagnostics(
  diagnostics: SessionContinuityDiagnostics
): string {
  const parts = [
    `Generation: ${diagnostics.actualPath}`,
    `preferred ${diagnostics.preferredPath}`,
    `confidence ${diagnostics.confidence}`
  ];

  if (diagnostics.fallbackReason) {
    parts.push(`reason ${describeFallbackReason(diagnostics.fallbackReason)}`);
  }

  return parts.join(" | ");
}

function formatEvidenceCounts(entry: SessionContinuityAuditEntry): string {
  const { evidenceCounts } = entry;

  return [
    `successful ${evidenceCounts.successfulCommands}`,
    `failed ${evidenceCounts.failedCommands}`,
    `file writes ${evidenceCounts.fileWrites}`,
    `next steps ${evidenceCounts.nextSteps}`,
    `untried ${evidenceCounts.untried}`
  ].join(" | ");
}

export function formatSessionContinuityAuditDrillDown(
  entry: SessionContinuityAuditEntry
): string[] {
  const warnings = normalizeSessionContinuityWarnings(entry.warnings);
  const lines = [
    `Confidence: ${normalizeSessionContinuityConfidence(entry.confidence, warnings, entry.fallbackReason)}`,
    `Evidence: ${formatEvidenceCounts(entry)}`
  ];

  if (warnings.length > 0) {
    lines.push("Warnings:", ...warnings.map((warning) => `- ${warning}`));
  }

  if (entry.writtenPaths.length === 0) {
    lines.push("Written paths: none");
    return lines;
  }

  lines.push("Written paths:", ...entry.writtenPaths.map((filePath) => `- ${filePath}`));
  return lines;
}

export function toSessionContinuityDiagnostics(
  entry: SessionContinuityAuditEntry
): SessionContinuityDiagnostics {
  const warnings = normalizeSessionContinuityWarnings(entry.warnings);
  return {
    generatedAt: entry.generatedAt,
    rolloutPath: entry.rolloutPath,
    sourceSessionId: entry.sourceSessionId,
    preferredPath: entry.preferredPath,
    actualPath: entry.actualPath,
    confidence: normalizeSessionContinuityConfidence(entry.confidence, warnings, entry.fallbackReason),
    warnings,
    fallbackReason: entry.fallbackReason,
    codexExitCode: entry.codexExitCode,
    evidenceCounts: entry.evidenceCounts
  };
}

export function normalizeContinuityRecoveryRecord(
  record: ContinuityRecoveryRecord
): ContinuityRecoveryRecord {
  const warnings = normalizeSessionContinuityWarnings(record.warnings);
  return {
    ...record,
    confidence: normalizeSessionContinuityConfidence(
      record.confidence,
      warnings,
      record.fallbackReason
    ),
    warnings
  };
}

export function normalizeSessionContinuityAuditTrigger(
  trigger?: SessionContinuityAuditTrigger
): SessionContinuityAuditTrigger | "legacy" {
  return trigger ?? "legacy";
}

export function normalizeSessionContinuityWriteMode(
  writeMode?: SessionContinuityWriteMode
): SessionContinuityWriteMode {
  return writeMode === "replace" ? "replace" : "merge";
}

interface BuildSessionContinuityAuditEntryOptions {
  trigger?: SessionContinuityAuditTrigger;
  writeMode?: SessionContinuityWriteMode;
}

export function buildSessionContinuityAuditEntry(
  project: ProjectContext,
  config: AppConfig,
  diagnostics: SessionContinuityDiagnostics,
  writtenPaths: string[],
  scope: SessionContinuityScope | "both",
  options: BuildSessionContinuityAuditEntryOptions = {}
): SessionContinuityAuditEntry {
  return {
    generatedAt: diagnostics.generatedAt,
    projectId: project.projectId,
    worktreeId: project.worktreeId,
    configuredExtractorMode: config.extractorMode,
    trigger: options.trigger ?? "manual-save",
    writeMode: options.writeMode ?? "merge",
    scope,
    rolloutPath: diagnostics.rolloutPath,
    sourceSessionId: diagnostics.sourceSessionId,
    preferredPath: diagnostics.preferredPath,
    actualPath: diagnostics.actualPath,
    confidence: diagnostics.confidence,
    warnings: diagnostics.warnings,
    fallbackReason: diagnostics.fallbackReason,
    codexExitCode: diagnostics.codexExitCode,
    evidenceCounts: diagnostics.evidenceCounts,
    writtenPaths
  };
}
