import { buildRuntimeContext } from "../runtime/runtime-context.js";
import {
  isPrimaryRolloutEvidence,
  listRolloutFiles,
  matchesProjectContext,
  readRolloutMeta
} from "../domain/rollout.js";

interface SyncOptions {
  cwd?: string;
  rollout?: string;
  force?: boolean;
}

export async function runSync(options: SyncOptions = {}): Promise<string> {
  const runtime = await buildRuntimeContext(options.cwd);
  let rolloutPath = options.rollout;

  if (!rolloutPath) {
    const rollouts = (await listRolloutFiles()).sort().reverse();
    for (const candidate of rollouts) {
      const meta = await readRolloutMeta(candidate);
      if (!meta || !isPrimaryRolloutEvidence(meta)) {
        continue;
      }

      if (matchesProjectContext(meta, runtime.project)) {
        rolloutPath = candidate;
        break;
      }
    }
  }

  if (!rolloutPath) {
    return "No rollout file could be found for the current project.";
  }

  const result = await runtime.syncService.syncRollout(rolloutPath, options.force);
  return result.message;
}
