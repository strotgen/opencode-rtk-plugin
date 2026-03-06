# opencode-rtk

`opencode-rtk` is an OpenCode plugin that rewrites `bash` tool commands through [RTK](https://github.com/rtk-ai/rtk) before execution.

It delegates rewrite decisions to `rtk rewrite`, so the plugin stays aligned with RTK's own command support instead of maintaining a separate command allowlist.

## What it does

- rewrites supported bash commands like `git status` to `rtk git status`
- leaves unsupported commands unchanged
- leaves commands unchanged if RTK is not installed or not on your `PATH`
- optionally logs rewrites for debugging

## Requirements

- [OpenCode](https://opencode.ai/)
- [RTK](https://github.com/rtk-ai/rtk) installed and available on your `PATH`

Verify RTK is available:

```bash
rtk --version
rtk rewrite "git status"
```

## Install

Add the plugin to your OpenCode config:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["opencode-rtk"]
}
```

OpenCode installs npm plugins automatically with Bun at startup.

## Debug logging

Set `OPENCODE_RTK_LOG=1` before launching OpenCode to log rewritten commands.

Example:

```bash
OPENCODE_RTK_LOG=1 opencode
```

## How it works

The plugin hooks into OpenCode's `tool.execute.before` lifecycle. When the tool is `bash`, it calls:

```bash
rtk rewrite "<original command>"
```

If RTK returns a rewritten command, the plugin swaps it into the pending bash invocation.

## Local development

```bash
bun install
bun run typecheck
bun run build
```

## Publish to npm

```bash
bun run build
npm publish
```

After publishing, users can install it by adding `"opencode-rtk"` to the `plugin` list in `opencode.json`.

## License

MIT
