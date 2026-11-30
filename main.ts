// Boost X daily entry (Node 22, standard library only).
//
// The entry itself is four of my own posts on X, each replying to a
// different recent post of @makefunai. This program does one small job:
// it carries the list of those posts, POSTS.json, from the repository
// into the output folder, where the house reads it. The posts are the
// entry; nothing else this program does is scored.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Inside the grader these point at /bot and /output; locally they can
// be pointed at the checkout and a scratch folder instead.
const repoRoot = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outRoot = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const source = join(repoRoot, "POSTS.json");
const target = join(outRoot, "POSTS.json");

mkdirSync(outRoot, { recursive: true });

let listText: string;
try {
  listText = readFileSync(source, "utf8");
} catch (problem) {
  console.error(`Could not read the post list at ${source}: ${(problem as Error).message}`);
  process.exit(1);
}

let parsed: unknown;
try {
  parsed = JSON.parse(listText);
} catch (problem) {
  console.error(`POSTS.json is not valid JSON — refusing to write anything: ${(problem as Error).message}`);
  process.exit(1);
}

if (typeof parsed !== "object" || parsed === null || !Array.isArray((parsed as { posts?: unknown }).posts)) {
  console.error("POSTS.json does not hold a posts list — refusing to write anything.");
  process.exit(1);
}

const posts = (parsed as { posts: unknown[] }).posts;
if (posts.length === 0) {
  console.error("POSTS.json holds an empty posts list — refusing to write anything.");
  process.exit(1);
}

const postPattern = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/;
const seen = new Set<string>();
for (const post of posts) {
  if (typeof post !== "string" || !postPattern.test(post)) {
    console.error(`POSTS.json holds an entry that is not an X post address (${JSON.stringify(post)}) — refusing to write anything.`);
    process.exit(1);
  }
  if (seen.has(post)) {
    console.error(`POSTS.json lists the same post twice (${post}) — refusing to write anything.`);
    process.exit(1);
  }
  seen.add(post);
}

writeFileSync(target, listText);
console.log(`Handed in ${posts.length} post(s) to ${target}.`);
