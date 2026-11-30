// Boost X daily entry — a tiny Node program (standard library only,
// Node 22).
//
// The entry is the four X posts listed in POSTS.json: my own posts,
// each replying to a different recent post of @makefunai. This program
// simply moves that list from the repository into the folder the house
// reads, after checking the list is well formed.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Where the house puts the code and where it expects the result.
// Locally, point both at the checkout and a scratch folder.
const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";

function fail(message: string): never {
  console.error(`main.ts: ${message} — refusing to write anything.`);
  process.exit(1);
}

// The house always sets the output folder, so a missing one means the
// program was started wrong, not that it should guess somewhere.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR;
if (outputDir === undefined || outputDir === "") {
  fail("MAKEFUN_OUTPUT_DIR is not set — set it to the folder the house reads");
}

const listPath = join(botDir, "POSTS.json");
const outPath = join(outputDir, "POSTS.json");

try {
  mkdirSync(outputDir, { recursive: true });
} catch (err) {
  fail(`cannot create output folder ${outputDir} (${(err as Error).message})`);
}

let raw: string;
try {
  raw = readFileSync(listPath, "utf8");
} catch (err) {
  fail(`could not read ${listPath} (${(err as Error).message})`);
}

let data: unknown;
try {
  data = JSON.parse(raw);
} catch (err) {
  fail(`POSTS.json is not valid JSON (${(err as Error).message})`);
}

if (
  typeof data !== "object" ||
  data === null ||
  !Array.isArray((data as { posts?: unknown }).posts)
) {
  fail("POSTS.json does not contain a posts array");
}

const posts = (data as { posts: unknown[] }).posts;
if (posts.length === 0) {
  fail("POSTS.json contains an empty posts list");
}

const address = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/;
const seen = new Set<string>();
for (const entry of posts) {
  if (typeof entry !== "string" || !address.test(entry)) {
    fail(`not an X post address: ${JSON.stringify(entry)}`);
  }
  if (seen.has(entry)) {
    fail(`post listed twice: ${entry}`);
  }
  seen.add(entry);
}

try {
  writeFileSync(outPath, raw);
} catch (err) {
  fail(`cannot write ${outPath} (${(err as Error).message})`);
}
console.log(`Wrote ${posts.length} post(s) to ${outPath}.`);
