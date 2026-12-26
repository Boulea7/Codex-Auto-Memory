import { codexChildEnv } from "../util/codex-home.js";
import { runCommandCapture } from "../util/process.js";
import {
  sanitizeKnownPathsInText,
  sanitizePublicPath,
  sanitizePublicPathList,
  type PublicPathContext
} from "../util/public-paths.js";
import {
  filterUnsafeTopicDiagnostics,
  type RetrievalSidecarCheck,
  type TopicFileDiagnostic
} from "../domain/memory-store.js";
import {
  buildInstructionReviewLane,
  getDreamCandidateProposalArtifactPath,
  getLatestDreamProposalCandidate,
  listDreamCandidates
} from "../domain/dream-candidates.js";
import { buildResolvedCliCommand } from "../integration/retrieval-contract.js";
import { buildNativeReadinessReport, parseCodexFeatures } from "../runtime/codex-features.js";
import { buildRuntimeContext } from "../runtime/runtime-context.js";

interface DoctorOptions {
  cwd?: string;
  json?: boolean;
}

type DoctorRecommendedRoute = "companion";

interface DoctorTopicDiagnostics {
  status: "ok" | "warning";
  summary: string;
  diagnostics: TopicFileDiagnostic[];
}

interface DoctorRetrievalSidecar {
  status: "ok" | "warning";
  summary: string;
  repairCommand: string;
  checks: RetrievalSidecarCheck[];
}

interface DoctorInstructionProposalLane {
  status: "ok" | "warning";
  summary: string;
  detectedTargets: string[];
  candidateRecoveryPath: string;
  latestProposalArtifactPath: string | null;
  latestCandidateId: string | null;
  selectedTargetFile: string | null;
  selectedTargetKind: string | null;
  targetHost: string | null;
  applyReadinessStatus: string | null;
  recommendedInspectCommand: string;
  recommendedApplyPrepCommand: string;
  recommendedVerifyApplyCommand: string;
}

function buildDoctorTopicDiagnostics(diagnostics: TopicFileDiagnostic[]): DoctorTopicDiagnostics {
  return diagnostics.length === 0
    ? {
        status: "ok",
        summary: "No unsafe topic files were detected.",
        diagnostics
      }
    : {
        status: "warning",
        summary: `${diagnostics.length} unsafe topic file(s) were detected in the Markdown canonical store.`,
        diagnostics
      };
}

function buildDoctorRetrievalSidecar(
  checks: RetrievalSidecarCheck[],
  projectRoot: string
): DoctorRetrievalSidecar {
  const degradedChecks = checks.filter((check) => check.status !== "ok");
  const requestedScope =
    new Set(degradedChecks.map((check) => check.scope)).size === 1
      ? degradedChecks[0]?.scope ?? "all"
      : "all";
  const requestedState =
    new Set(degradedChecks.map((check) => check.state)).size === 1
      ? degradedChecks[0]?.state ?? "all"
      : "all";
  return {
    status: degradedChecks.length === 0 ? "ok" : "warning",
    summary:
      degradedChecks.length === 0
        ? "All inspected retrieval sidecars are current."
        : "One or more retrieval sidecars are missing, invalid, or stale. Recall still falls back to Markdown canonical memory safely.",
    repairCommand: buildResolvedCliCommand(
      `memory reindex --scope ${requestedScope} --state ${requestedState}`,
      {
        cwd: projectRoot
      }
    ),
    checks
  };
}

export async function runDoctor(options: DoctorOptions = {}): Promise<string> {
  const runtime = await buildRuntimeContext(options.cwd, {}, {
    ensureMemoryLayout: false,
    loadConfig: {
      allowProjectCodexBinaryOverride: false,
      allowLocalCodexBinaryOverride: false
    }
  });
  const featureResult = runCommandCapture(
    runtime.loadedConfig.config.codexBinary,
    ["features", "list"],
    runtime.project.cwd,
    codexChildEnv()
  );
  const parsedFeatures =
    featureResult.exitCode === 0 ? parseCodexFeatures(featureResult.stdout) : [];
  const readiness = buildNativeReadinessReport(parsedFeatures);
  const retrievalSidecar = buildDoctorRetrievalSidecar(
    await runtime.syncService.memoryStore.inspectRetrievalSidecars(),
    runtime.project.projectRoot
  );
  const topicDiagnostics = buildDoctorTopicDiagnostics(
    filterUnsafeTopicDiagnostics(
      await runtime.syncService.memoryStore.inspectTopicFiles({
        scope: "all",
        state: "all"
      })
    )
  );
  const layoutDiagnostics = await runtime.syncService.memoryStore.inspectLayoutDiagnostics({
    scope: "all",
    state: "all"
  });
  const instructionReviewLane = await buildInstructionReviewLane(runtime);
  const dreamCandidates = await listDreamCandidates(runtime);
  const latestInstructionProposalCandidate = getLatestDreamProposalCandidate(dreamCandidates.entries);
  const instructionProposalLane: DoctorInstructionProposalLane = {
    status: latestInstructionProposalCandidate ? "warning" : "ok",
    summary: latestInstructionProposalCandidate
      ? "Instruction proposal artifacts are present for reviewer-only follow-up."
      : "No instruction proposal artifacts are waiting for reviewer follow-up.",
    detectedTargets: instructionReviewLane.detectedInstructionTargets,
    latestProposalArtifactPath: instructionReviewLane.latestProposalArtifactPath,
    latestCandidateId: instructionReviewLane.latestCandidateId,
    selectedTargetFile: instructionReviewLane.selectedTargetFile,
    selectedTargetKind: instructionReviewLane.selectedTargetKind,
    targetHost: instructionReviewLane.targetHost,
    applyReadinessStatus: instructionReviewLane.applyReadinessStatus ?? null,
    candidateRecoveryPath: instructionReviewLane.candidateRecoveryPath,
    recommendedInspectCommand: instructionReviewLane.recommendedInspectCommand,
    recommendedApplyPrepCommand: instructionReviewLane.recommendedApplyPrepCommand,
    recommendedVerifyApplyCommand: instructionReviewLane.recommendedVerifyApplyCommand
  };
  const recommendedRoute: DoctorRecommendedRoute = "companion";
  const recommendedActionCommand = buildResolvedCliCommand("mcp doctor --host codex", {
    cwd: runtime.project.projectRoot
  });
  const recommendedDoctorCommand = buildResolvedCliCommand("doctor --json", {
    cwd: runtime.project.projectRoot
  });
  const recommendedAction = [
    `Run ${recommendedActionCommand} to inspect the operational retrieval route for this project.`,
    retrievalSidecar.status === "warning"
      ? `If retrieval sidecars remain degraded after that review, rebuild them with ${retrievalSidecar.repairCommand}.`
      : null
  ]
    .filter((line): line is string => line !== null)
    .join(" ");
  const publicPathContext: PublicPathContext = {
    projectRoot: runtime.project.projectRoot,
    memoryRoot: runtime.syncService.memoryStore.paths.baseDir
  };
  const knownPaths = [
    runtime.project.projectRoot,
    runtime.syncService.memoryStore.paths.baseDir,
    ...runtime.loadedConfig.files,
    ...(instructionProposalLane.latestProposalArtifactPath
      ? [instructionProposalLane.latestProposalArtifactPath]
      : []),
    ...(instructionProposalLane.selectedTargetFile ? [instructionProposalLane.selectedTargetFile] : []),
    instructionProposalLane.candidateRecoveryPath,
    ...instructionProposalLane.detectedTargets
  ];
  const publicWarnings = runtime.loadedConfig.warnings.map((warning) =>
    sanitizeKnownPathsInText(warning, knownPaths, publicPathContext)
  );
  const publicRetrievalSidecar = {
    ...retrievalSidecar,
    repairCommand: sanitizeKnownPathsInText(
      retrievalSidecar.repairCommand,
      knownPaths,
      publicPathContext
    ),
    checks: retrievalSidecar.checks.map((check) => ({
      ...check,
      indexPath: sanitizePublicPath(check.indexPath, publicPathContext) ?? check.indexPath
    }))
  };
  const publicTopicDiagnostics = {
    ...topicDiagnostics,
    diagnostics: topicDiagnostics.diagnostics.map((diagnostic) => ({
      ...diagnostic,
      path: sanitizePublicPath(diagnostic.path, publicPathContext) ?? diagnostic.path
    }))
  };
  const publicLayoutDiagnostics = layoutDiagnostics.map((diagnostic) => ({
    ...diagnostic,
    path: sanitizePublicPath(diagnostic.path, publicPathContext) ?? diagnostic.path
  }));
  const publicInstructionProposalLane: DoctorInstructionProposalLane = {
    ...instructionProposalLane,
    latestProposalArtifactPath: sanitizePublicPath(
      instructionProposalLane.latestProposalArtifactPath,
      publicPathContext
    ),
    selectedTargetFile: sanitizePublicPath(
      instructionProposalLane.selectedTargetFile,
      publicPathContext
    ),
    candidateRecoveryPath:
      sanitizePublicPath(instructionProposalLane.candidateRecoveryPath, publicPathContext) ??
      instructionProposalLane.candidateRecoveryPath,
    detectedTargets: sanitizePublicPathList(
      instructionProposalLane.detectedTargets,
      publicPathContext
    )
  };

  if (options.json) {
    return JSON.stringify(
      {
        projectRoot:
          sanitizePublicPath(runtime.project.projectRoot, publicPathContext) ??
          runtime.project.projectRoot,
        projectId: runtime.project.projectId,
        worktreeId: runtime.project.worktreeId,
        memoryRoot:
          sanitizePublicPath(runtime.syncService.memoryStore.paths.baseDir, publicPathContext) ??
          runtime.syncService.memoryStore.paths.baseDir,
        autoMemoryEnabled: runtime.loadedConfig.config.autoMemoryEnabled,
        extractorMode: runtime.loadedConfig.config.extractorMode,
        configFiles: sanitizePublicPathList(runtime.loadedConfig.files, publicPathContext),
        warnings: publicWarnings,
        recommendedRoute,
        recommendedAction,
        recommendedActionCommand,
        recommendedDoctorCommand,
        retrievalSidecar: publicRetrievalSidecar,
        topicDiagnostics: publicTopicDiagnostics,
        layoutDiagnostics: publicLayoutDiagnostics,
        instructionProposalLane: publicInstructionProposalLane,
        features: parsedFeatures,
        readiness
      },
      null,
      2
    );
  }

  const lines = [
    "Codex Auto Memory Doctor",
    `Project root: ${sanitizePublicPath(runtime.project.projectRoot, publicPathContext) ?? runtime.project.projectRoot}`,
    `Project id: ${runtime.project.projectId}`,
    `Worktree id: ${runtime.project.worktreeId}`,
    `Memory root: ${sanitizePublicPath(runtime.syncService.memoryStore.paths.baseDir, publicPathContext) ?? runtime.syncService.memoryStore.paths.baseDir}`,
    `Auto memory enabled: ${runtime.loadedConfig.config.autoMemoryEnabled}`,
    `Extractor mode: ${runtime.loadedConfig.config.extractorMode}`,
    `Recommended route: ${recommendedRoute}`,
    `Recommended next step: ${recommendedAction}`,
    `Recommended next-step command: ${recommendedActionCommand}`,
    `Recommended doctor command: ${recommendedDoctorCommand}`,
    `Retrieval sidecar: ${publicRetrievalSidecar.status} (${publicRetrievalSidecar.summary})`,
    `Topic diagnostics: ${publicTopicDiagnostics.status} (${publicTopicDiagnostics.summary})`,
    `Layout diagnostics: ${publicLayoutDiagnostics.length === 0 ? "none" : publicLayoutDiagnostics.length}`,
    `Instruction proposal lane: ${publicInstructionProposalLane.status} (${publicInstructionProposalLane.summary})`,
    `Companion session source: rollout-jsonl`,
    `Companion runtime injector: wrapper-base-instructions`,
    `Config files: ${runtime.loadedConfig.files.length ? sanitizePublicPathList(runtime.loadedConfig.files, publicPathContext).join(", ") : "none"}`,
    ...publicWarnings.map((warning) => `Warning: ${warning}`),
    "",
    "Native memory/hooks readiness:",
    `- memories: ${readiness.memories ? `${readiness.memories.stage}/${readiness.memories.enabled}` : "missing"}`,
    `- ${readiness.hooks?.name ?? "codex_hooks"}: ${readiness.hooks ? `${readiness.hooks.stage}/${readiness.hooks.enabled}` : "missing"}`,
    `- summary: ${readiness.summary}`,
    "",
    "Host/UI signals:",
    `- Codex App Server: ${readiness.appServer ? `${readiness.appServer.stage}/${readiness.appServer.enabled}` : "missing"}`,
    ...(publicRetrievalSidecar.status === "warning"
      ? [
          "",
          "Retrieval sidecar diagnostics:",
          `- Repair command: ${publicRetrievalSidecar.repairCommand}`,
          ...publicRetrievalSidecar.checks.map(
            (check) =>
              `- ${check.scope}/${check.state}: ${check.status}${check.fallbackReason ? ` (${check.fallbackReason})` : ""} | index: ${check.indexPath} | generatedAt: ${check.generatedAt ?? "none"}`
          )
        ]
      : []),
    ...(publicTopicDiagnostics.status === "warning"
      ? [
          "",
          "Topic diagnostics:",
          ...publicTopicDiagnostics.diagnostics.map(
            (diagnostic) =>
              `- ${diagnostic.scope}/${diagnostic.state}/${diagnostic.topic}: unsafe (${diagnostic.unsafeReason ?? "unknown reason"}) | entries=${diagnostic.entryCount} | malformed=${diagnostic.invalidEntryBlockCount} | manualContent=${diagnostic.manualContentDetected ? "yes" : "no"}`
          )
        ]
      : []),
    ...(publicLayoutDiagnostics.length > 0
      ? [
          "",
          "Layout diagnostics:",
          ...publicLayoutDiagnostics.map(
            (diagnostic) =>
              `- ${diagnostic.scope}/${diagnostic.state}/${diagnostic.fileName}: ${diagnostic.kind}`
          )
        ]
      : []),
    "",
    "Codex feature flags:",
    featureResult.exitCode === 0
      ? featureResult.stdout.trim()
        : `Unable to inspect feature flags: ${featureResult.stderr.trim() || "unknown error"}`
  ];

  return lines.join("\n");
}
