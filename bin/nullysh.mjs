#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const entry = fileURLToPath(new URL("../scripts/nullysh.ts", import.meta.url));
const result = spawnSync(
  process.execPath,
  [
    "--import",
    new URL("../node_modules/tsx/dist/loader.mjs", import.meta.url).href,
    entry,
    ...process.argv.slice(2),
  ],
  { stdio: "inherit", windowsHide: true },
);
if (result.error) {
  process.stderr.write(
    JSON.stringify({ ok: false, error: result.error.message }) + "\n",
  );
  process.exitCode = 1;
} else process.exitCode = result.status ?? 1;
