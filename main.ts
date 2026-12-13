// Validator for this Boost X entry (round of 2026-12-12 20:00 UTC,
// competition boost-x-daily-20261212-2000).
//
// The entry itself is the set of X posts listed in POSTS.json: up to four
// quote posts by one public account (@anhaonb66), each answering a
// different @makefunai pool post and carrying the play code
// makefun-oak-river-lantern. This program checks the local list before
// it is submitted: shape, count, URL form, one shared account, distinct
// post ids. It also writes a canonical copy of the list to the output
// directory so two runs produce byte-identical output. It does no
// network access; the house reads the posts themselves at submission
// time and again at the deadline.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

type PostRef = {
  url: string;
  handle: string;
  id: string;
};

const MAX_POSTS = 4;
const EXPECTED_HANDLE = "anhaonb66";
const STATUS_URL = /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d{1,25})$/;

function loadPosts(): unknown {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    process.env.MAKEFUN_BOT_DIR ? join(process.env.MAKEFUN_BOT_DIR, "POSTS.json") : "",
    join(scriptDir, "POSTS.json"),
    join(process.cwd(), "POSTS.json"),
  ].filter(Boolean);
  for (const path of candidates) {
    try {
      return JSON.parse(readFileSync(path, "utf8"));
    } catch {
      // try the next candidate
    }
  }
  throw new Error("POSTS.json not found next to main.ts or in the working directory");
}

function parsePost(raw: unknown, index: number): PostRef {
  if (typeof raw !== "string") {
    throw new Error(`posts[${index}] is not a string`);
  }
  const match = STATUS_URL.exec(raw.trim());
  if (!match) {
    throw new Error(`posts[${index}] is not an x.com status URL: ${raw}`);
  }
  // Canonicalise to x.com so the output copy is stable regardless of
  // which host the list was written with.
  return {
    url: `https://x.com/${match[1]}/status/${match[2]}`,
    handle: match[1],
    id: match[2],
  };
}

function main(): void {
  const data = loadPosts() as { posts?: unknown };
  if (!Array.isArray(data.posts)) {
    throw new Error("POSTS.json must hold an object with a posts array");
  }
  if (data.posts.length < 1 || data.posts.length > MAX_POSTS) {
    throw new Error(`expected 1 to ${MAX_POSTS} posts, found ${data.posts.length}`);
  }

  const posts = data.posts.map(parsePost);

  // Every post must come from the one account this entry posts from.
  for (const post of posts) {
    if (post.handle.toLowerCase() !== EXPECTED_HANDLE) {
      throw new Error(
        `posts must all come from @${EXPECTED_HANDLE}: saw @${post.handle}`,
      );
    }
  }

  // Each listed post must be a distinct post: the bounty scores up to
  // four posts answering four different pool posts, so a repeated id
  // would waste a slot and misstate the entry.
  const seen = new Set<string>();
  for (const post of posts) {
    if (seen.has(post.id)) {
      throw new Error(`duplicate post id in list: ${post.id}`);
    }
    seen.add(post.id);
  }

  // Placeholder ids (1000000000000000001..4) marked the pre-posting
  // scaffold state. The real posts are published now, so a placeholder
  // id means the list was reverted by mistake: fail hard instead of
  // letting a placeholder entry reach submission.
  const placeholders = posts.filter((post) => /^100000000000000000[1-4]$/.test(post.id));
  if (placeholders.length > 0) {
    throw new Error(
      `${placeholders.length} placeholder post id(s) still in POSTS.json — replace with real post URLs`,
    );
  }

  // Post ids are snowflakes: a real id in this round is 19 digits.
  // Anything much shorter is a typo, not a post.
  for (const post of posts) {
    if (post.id.length < 18) {
      throw new Error(`post id looks truncated: ${post.id}`);
    }
  }

  // Write a canonical copy to the output directory: fixed key order,
  // two-space indent, trailing newline. The harness runs this program
  // twice and expects identical bytes.
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  try {
    mkdirSync(outDir, { recursive: true });
    const canonical = JSON.stringify({ posts: posts.map((post) => post.url) }, null, 2) + "\n";
    writeFileSync(join(outDir, "posts.json"), canonical, "utf8");
  } catch {
    // A read-only or absent output directory must not fail validation
    // when the program is run locally by hand.
    console.log("note: output directory not writable; canonical copy skipped");
  }

  const ids = posts.map((post) => post.id).join(", ");
  console.log(`OK: ${posts.length} post(s) by @${EXPECTED_HANDLE} — ids ${ids}`);
  if (posts.length < MAX_POSTS) {
    console.log(`note: ${MAX_POSTS - posts.length} slot(s) unused; up to ${MAX_POSTS} posts may be listed`);
  }
}

try {
  main();
} catch (error) {
  console.error(`INVALID: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
