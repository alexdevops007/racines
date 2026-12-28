import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readConfig = (path) =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));

test("Both Vercel project roots serve the same Nuxt output and API routes", () => {
  const root = readConfig("../vercel.json");
  const web = readConfig("../apps/web/vercel.json");
  assert.equal(root.outputDirectory, `apps/web/${web.outputDirectory}`);
  assert.deepEqual(root.rewrites, web.rewrites);
  assert.deepEqual(root.headers, web.headers);
  assert.equal(root.buildCommand, web.buildCommand);
  assert.equal(root.installCommand, web.installCommand);
});
