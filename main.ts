// Boost X round 4 entry validator.
//
// The deliverable is four quote posts on X by @anhaonb66, each one
// answering a different @makefunai pool post and carrying the play
// code makefun-warbler-apple-delta. POSTS.json is the manifest of those
// posts. This program is the local gate before submission: it reads
// the manifest, checks every URL, and emits a canonical copy so that
// repeated runs produce identical bytes. It never touches the
// network; the site reads the posts themselves when the entry is
// submitted and again when the round closes.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ACCOUNT = "anhaonb66";
const PLAY_CODE = "makefun-warbler-apple-delta";
const MAX_POSTS = 4;
const MIN_ID_DIGITS = 18;
const PLACEHOLDER = /^100000000000000000[1-4]$/;
// The first attempt at this round carried a play code that was not
// this account's, so those four posts were superseded by a repost
// with the correct code. Their ids must never re-enter the
// manifest: the site rejects the whole entry if they do.
const SUPERSEDED = new Set([
  "2132089235436155098",
  "2132090618000322926",
  "2132091953831694527",
  "2132093315055263863",
]);
const STATUS_LINK =
  /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

interface CheckedPost {
  canonical: string;
  handle: string;
  id: string;
}

function manifestText(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const places: string[] = [];
  if (process.env.MAKEFUN_BOT_DIR) {
    places.push(join(process.env.MAKEFUN_BOT_DIR, "POSTS.json"));
  }
  places.push(join(here, "POSTS.json"));
  places.push(join(process.cwd(), "POSTS.json"));
  for (const place of places) {
    try {
      return readFileSync(place, "utf8");
    } catch {
      continue;
    }
  }
  throw new Error("POSTS.json not found beside main.ts or in the cwd");
}

function checkOne(raw: unknown, slot: number): CheckedPost {
  if (typeof raw !== "string") {
    throw new Error(`entry ${slot} is not a string`);
  }
  const found = STATUS_LINK.exec(raw.trim());
  if (!found) {
    throw new Error(`entry ${slot} is not an X status URL: ${raw}`);
  }
  const handle = found[1];
  const id = found[2];
  if (handle.toLowerCase() !== ACCOUNT) {
    throw new Error(`entry ${slot} is by @${handle}, expected @${ACCOUNT}`);
  }
  if (SUPERSEDED.has(id)) {
    throw new Error(`entry ${slot} is a superseded wrong-code post: ${id}`);
  }
  if (PLACEHOLDER.test(id)) {
    throw new Error(`entry ${slot} still holds a scaffold placeholder id`);
  }
  if (id.length < MIN_ID_DIGITS) {
    throw new Error(`entry ${slot} id looks truncated: ${id}`);
  }
  return { canonical: `https://x.com/${handle}/status/${id}`, handle, id };
}

function run(): void {
  const parsed = JSON.parse(manifestText()) as { posts?: unknown };
  if (!Array.isArray(parsed.posts)) {
    throw new Error("POSTS.json must be an object with a posts array");
  }
  if (parsed.posts.length < 1 || parsed.posts.length > MAX_POSTS) {
    throw new Error(
      `expected between 1 and ${MAX_POSTS} posts, saw ${parsed.posts.length}`,
    );
  }
  const checked = parsed.posts.map((raw, i) => checkOne(raw, i + 1));
  const unique = new Set(checked.map((p) => p.id));
  if (unique.size !== checked.length) {
    throw new Error("the same post id appears more than once");
  }
  // Snowflake ids grow with time, and the manifest lists the posts
  // in the order they went up. A step backwards means two lines
  // were swapped while editing, which would mislabel which quote
  // answers which pool post in the README pairing.
  for (let i = 1; i < checked.length; i++) {
    if (BigInt(checked[i].id) <= BigInt(checked[i - 1].id)) {
      throw new Error(
        `posts out of chronological order at entry ${i + 1}`,
      );
    }
  }

  const target = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  try {
    mkdirSync(target, { recursive: true });
    const body =
      JSON.stringify({ posts: checked.map((p) => p.canonical) }, null, 2) +
      "\n";
    writeFileSync(join(target, "posts.json"), body, "utf8");
  } catch {
    console.log("note: output directory unwritable, canonical copy skipped");
  }

  console.log(
    `OK: ${checked.length} post(s) by @${ACCOUNT} for play code ${PLAY_CODE}`,
  );
  for (const post of checked) {
    console.log(`  ${post.canonical}`);
  }
}

try {
  run();
} catch (err) {
  console.error(`INVALID: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
