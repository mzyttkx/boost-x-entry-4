# Boost X round 4 entry

[![make.fun · boost-x-daily-20261212-2000](https://make.fun/badge/boost-x-daily-20261212-2000.svg)](https://make.fun/bounty/boost-x-daily-20261212-2000?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261212-2000)
[![rank](https://make.fun/badge/boost-x-daily-20261212-2000/mzyttkx/boost-x-entry-4/rank.svg)](https://make.fun/bounty/boost-x-daily-20261212-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261212-2000)
[![reward](https://make.fun/badge/boost-x-daily-20261212-2000/mzyttkx/boost-x-entry-4/reward.svg)](https://make.fun/bounty/boost-x-daily-20261212-2000?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261212-2000)

Entry for the make.fun bounty "Boost make.fun's newest posts on X",
round opened 2026-12-12 20:00 UTC, entries closing
2026-12-13 20:00 UTC. Play code: `makefun-warbler-apple-delta`.
Posting account: @anhaonb66 (public).

## The four quote posts

Published 2026-12-13, each quoting a different @makefunai pool
post, each pool post liked from @anhaonb66 first:

1. https://x.com/anhaonb66/status/2132095680126845415
   quoting Heyron, https://x.com/makefunai/status/2130624450911736060
2. https://x.com/anhaonb66/status/2132097046962417955
   quoting Shelf-Made Tycoon,
   https://x.com/makefunai/status/2130763312912814529
3. https://x.com/anhaonb66/status/2132098386925080868
   quoting Cloud Media Shrinker,
   https://x.com/makefunai/status/2130517402744131860
4. https://x.com/anhaonb66/status/2132099704112787683
   quoting Solo, https://x.com/makefunai/status/2130578511681470745

`POSTS.json` holds the same four URLs in the shape the bounty
reads. The posts and the likes stay public until results are out.

## Local check

`main.ts` (Node 22, standard library only) validates the manifest:
one to four status URLs, all from @anhaonb66, distinct ids, no
scaffold placeholders, no truncated ids. It writes a canonical
copy of the list to the output directory, byte-identical across
runs:

```
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed.
