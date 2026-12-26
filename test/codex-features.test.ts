import { describe, expect, it } from "vitest";
import { buildExperimentalCodexHooksGuidance } from "../src/lib/integration/codex-stack.js";
import {
  buildNativeReadinessReport,
  parseCodexFeatures
} from "../src/lib/runtime/codex-features.js";

describe("codex feature parsing", () => {
  it("parses feature rows and produces a conservative readiness summary", () => {
    const features = parseCodexFeatures(`
apply_patch_freeform             under development  true
codex_hooks                      under development  false
memories                         under development  false
shell_tool                       stable             true
`);

    expect(features.find((feature) => feature.name === "memories")?.enabled).toBe(false);
    expect(features.find((feature) => feature.name === "codex_hooks")?.stage).toBe(
      "under development"
    );

    const readiness = buildNativeReadinessReport(features);
    expect(readiness.summary).toContain("Companion mode remains the primary path");
  });

  it("reports a guarded status even when native feature flags are enabled", () => {
    const readiness = buildNativeReadinessReport([
      {
        name: "memories",
        stage: "experimental",
        enabled: true
      },
      {
        name: "codex_hooks",
        stage: "experimental",
        enabled: true
      }
    ]);

    expect(readiness.summary).toContain("Native feature flags are enabled");
  });

  it.each([
    "hooks  stable  false\ncodex_hooks  experimental  true",
    "codex_hooks  experimental  true\nhooks  stable  false"
  ])("preserves disabled hooks when both names appear in %s", (output) => {
    const readiness = buildNativeReadinessReport(parseCodexFeatures(output));
    expect(readiness.hooks).toEqual({ name: "hooks", stage: "stable", enabled: false });
  });

  it("preserves the observed name on hosts with only the legacy alias", () => {
    const features = parseCodexFeatures("codex_hooks  under development  true");
    expect(buildNativeReadinessReport(features).hooks).toEqual({
      name: "codex_hooks",
      stage: "under development",
      enabled: true
    });
  });

  it.each(["", "unknown command: features", "memories  stable  true"])(
    "does not infer hooks from absent or unsupported feature output %s",
    (output) => {
      expect(buildNativeReadinessReport(parseCodexFeatures(output)).hooks).toBeNull();
    }
  );

  it("limits the static opt-in snippet to hosts reporting the legacy name", () => {
    const guidance = buildExperimentalCodexHooksGuidance();
    expect(guidance.featureFlag).toBe("codex_hooks");
    expect(guidance.snippet).toBe("codex_hooks = true");
    expect(guidance.notes.join(" ")).toContain("older hosts that report only `codex_hooks`");
    expect(guidance.notes.join(" ")).toContain("Keep explicit false settings");
  });

  it("accepts the renamed tui feature as the app-server signal", () => {
    const features = parseCodexFeatures(`
codex_hooks                      under development  false
memories                         under development  false
tui                              stable             true
`);

    const readiness = buildNativeReadinessReport(features);
    expect(readiness.appServer).toMatchObject({
      name: "tui",
      stage: "stable",
      enabled: true
    });
  });
});
