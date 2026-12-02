import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
test("CLI gera, recupera, avalia, exporta e processa lote CSV", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "nullysh-cli-")),
    env = { ...process.env, STUDIO_DATA_DIR: path.join(root, "data") };
  const run = (...args: string[]) =>
    JSON.parse(
      execFileSync(
        process.execPath,
        ["--import", "tsx", "scripts/nullysh.ts", ...args],
        { env, encoding: "utf8", maxBuffer: 4_000_000, windowsHide: true },
      ),
    );
  try {
    assert.equal(run("doctor").ok, true);
    const brief = path.join(root, "manifest.json");
    fs.writeFileSync(
      brief,
      JSON.stringify({
        product: { name: "Produto CLI QA", deliverables: ["Guia real"] },
      }),
    );
    const generated = run("generate", "--brief", brief, "--count", "1");
    assert.equal(generated.data.length, 1);
    const id = generated.data[0].id;
    const portable = path.join(root, "portable.nullysh.json");
    assert.equal(
      run("project-export", "--project", id, "--output", portable).ok,
      true,
    );
    assert.equal(
      JSON.parse(fs.readFileSync(portable, "utf8")).application,
      "nullysh-creative-studio",
    );
    assert.equal(run("evaluate", "--project", id).ok, true);
    const output = path.join(root, "result.png");
    assert.equal(
      run("export", "--project", id, "--output", output).data.width,
      1600,
    );
    assert.equal(fs.readFileSync(output).subarray(1, 4).toString(), "PNG");
    const csv = path.join(root, "products.csv");
    fs.writeFileSync(csv, "name,benefit\nGuia CSV QA,Aprenda o processo");
    const batch = run("batch", "--input", csv);
    assert.equal(batch.data.status, "complete");
    assert.equal(batch.data.done, 6);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
