import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { directWithCodex, providerStatus } from "./server/director";
test("diretor opcional fica desligado por padrão e valida resposta de processo mock", async () => {
  const oldEnabled = process.env.STUDIO_ENABLE_CODEX,
    oldEntry = process.env.STUDIO_CODEX_ENTRY,
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "nullysh-director-test-"));
  try {
    delete process.env.STUDIO_ENABLE_CODEX;
    assert.equal(providerStatus().codex.enabled, false);
    await assert.rejects(directWithCodex({ name: "Brief QA" }));
    const entry = path.join(dir, "codex-mock.mjs");
    await fs.writeFile(
      entry,
      `import fs from 'node:fs';const out=process.argv[process.argv.indexOf('--output-last-message')+1];fs.writeFileSync(out,JSON.stringify({direction:'swiss-editorial',headline:'Título real',subheadline:'Brief validado',rationale:'Resposta mock para testar o contrato.'}));`,
    );
    process.env.STUDIO_ENABLE_CODEX = "1";
    process.env.STUDIO_CODEX_ENTRY = entry;
    const result = await directWithCodex({ name: "Brief QA" });
    assert.equal(result.direction, "swiss-editorial");
    await fs.writeFile(
      entry,
      `import fs from 'node:fs';fs.writeFileSync(process.argv[process.argv.indexOf('--output-last-message')+1],'{"unexpected":true}');`,
    );
    await assert.rejects(directWithCodex({ name: "Brief QA" }));
  } finally {
    if (oldEnabled === undefined) delete process.env.STUDIO_ENABLE_CODEX;
    else process.env.STUDIO_ENABLE_CODEX = oldEnabled;
    if (oldEntry === undefined) delete process.env.STUDIO_CODEX_ENTRY;
    else process.env.STUDIO_CODEX_ENTRY = oldEntry;
    await fs.rm(dir, { recursive: true, force: true });
  }
});
