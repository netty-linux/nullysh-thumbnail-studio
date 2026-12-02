import fs from "node:fs/promises";
import { openapi } from "../server/openapi";
await fs.mkdir("docs", { recursive: true });
await fs.writeFile("docs/openapi.json", JSON.stringify(openapi, null, 2));
