import type { Plugin } from "@opencode-ai/plugin";

const rewriteCache = new Map<string, string | null>();

let hasLoggedMissingRtk = false;
let rtkPath: string | null | undefined;

const shouldLogRewrites = (): boolean => {
  const value = process.env.OPENCODE_RTK_LOG?.toLowerCase();
  return value === "1" || value === "true" || value === "yes";
};

const getRtkPath = (): string | null => {
  if (rtkPath === undefined) {
    rtkPath = Bun.which("rtk") ?? null;
  }

  return rtkPath ?? null;
};

const rewriteCommand = async (command: string): Promise<string | null> => {
  if (rewriteCache.has(command)) {
    return rewriteCache.get(command) ?? null;
  }

  const resolvedRtkPath = getRtkPath();
  if (!resolvedRtkPath) {
    rewriteCache.set(command, null);
    return null;
  }

  const proc = Bun.spawn([resolvedRtkPath, "rewrite", command], {
    stdout: "pipe",
    stderr: "ignore",
  });

  const stdout = proc.stdout;
  if (!stdout) {
    rewriteCache.set(command, null);
    return null;
  }

  const [rewritten, exitCode] = await Promise.all([
    new Response(stdout).text(),
    proc.exited,
  ]);

  if (exitCode !== 0) {
    rewriteCache.set(command, null);
    return null;
  }

  const nextCommand = rewritten.trim();
  if (!nextCommand || nextCommand === command) {
    rewriteCache.set(command, null);
    return null;
  }

  rewriteCache.set(command, nextCommand);
  return nextCommand;
};

export const RtkPlugin: Plugin = async ({ client }) => {
  if (!getRtkPath() && !hasLoggedMissingRtk) {
    hasLoggedMissingRtk = true;
    await client.app.log({
      body: {
        service: "opencode-rtk",
        level: "warn",
        message: "rtk not found on PATH; command rewrites are disabled",
      },
    });
  }

  return {
    "tool.execute.before": async (input, output) => {
      if (input.tool !== "bash") return;

      const command =
        typeof output.args?.command === "string"
          ? output.args.command.trim()
          : "";

      if (!command) return;

      const rewritten = await rewriteCommand(command);
      if (!rewritten) return;

      output.args.command = rewritten;

      if (!shouldLogRewrites()) {
        return;
      }

      await client.app.log({
        body: {
          service: "opencode-rtk",
          level: "info",
          message: `rewrote bash command: ${command} -> ${rewritten}`,
        },
      });
    },
  };
};

export default RtkPlugin;
