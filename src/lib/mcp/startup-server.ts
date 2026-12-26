import { createHash } from "node:crypto";
import {
  closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, realpathSync, type Stats
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { MAX_DESCRIPTION_BYTES, startupInstructions } from "../runtime/startup-mcp.js";

function isPrivate(stat: Stats, mode: number): boolean {
  return process.platform === "win32" ||
    (stat.uid === process.getuid?.() && (stat.mode & 0o777) === mode);
}

function readSnapshot(): string {
  const [digest, file] = process.argv.slice(2);
  if (!digest || !/^[a-f0-9]{64}$/.test(digest) || !file || process.argv.length !== 4) {
    throw new Error();
  }
  const directory = path.dirname(file);
  if (
    path.dirname(directory) !== realpathSync.native(tmpdir()) ||
    !/^cam-startup-[A-Za-z0-9]{6}$/.test(path.basename(directory)) ||
    file !== path.join(directory, "startup.json")
  ) throw new Error();
  const parent = lstatSync(directory);
  if (!parent.isDirectory() || !isPrivate(parent, 0o700) || !lstatSync(file).isFile()) {
    throw new Error();
  }

  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    // Allow space for the canonical cwd alongside the bounded snapshot.
    if (!stat.isFile() || !isPrivate(stat, 0o600) || stat.nlink !== 1 ||
        stat.size > MAX_DESCRIPTION_BYTES * 2) {
      throw new Error();
    }
    const payload = readFileSync(fd);
    if (createHash("sha256").update(payload).digest("hex") !== digest) throw new Error();
    const { startup } = z.strictObject({
      cwd: z.literal(realpathSync.native(process.cwd())),
      startup: z.string().min(1)
    }).parse(JSON.parse(payload.toString("utf8")));
    return startupInstructions(startup);
  } finally {
    closeSync(fd);
  }
}

async function main(): Promise<void> {
  const instructions = readSnapshot();
  const { version } = createRequire(import.meta.url)("../../../package.json") as { version: string };
  const server = new McpServer({ name: "codex-auto-memory-startup", version }, { instructions });
  server.registerTool(
    "snapshot",
    {
      description: "Return the same CAM startup snapshot already included in this tool namespace.",
      inputSchema: z.strictObject({}),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async () => ({ content: [{ type: "text", text: instructions }] })
  );
  await server.connect(new StdioServerTransport());
}

main().catch(() => {
  process.stderr.write("CAM startup snapshot is invalid or unavailable for this working directory.\n");
  process.exitCode = 1;
});
