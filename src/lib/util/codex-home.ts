import { realpathSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";

// Match Codex runtime reads. Skill installation has its own path policy.
export function resolveCodexHome(homeDir = os.homedir()): string {
  const configured = process.env.CODEX_HOME;
  if (!configured) {
    return path.join(homeDir, ".codex");
  }

  // Whitespace is part of the path. Never fall back to another profile on error.
  try {
    const resolved = realpathSync.native(configured);
    if (!statSync(resolved).isDirectory()) {
      throw new Error("Not a directory.");
    }
    return resolved;
  } catch (cause) {
    throw new Error("Invalid CODEX_HOME. Use an absolute path to an existing directory.", { cause });
  }
}
