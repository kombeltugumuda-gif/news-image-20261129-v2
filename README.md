# Sunday 29 November 2026: the world in one day (v2)

[![news-image-20261129](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/kombeltugumuda-gif/news-image-20261129-v2/rank.svg)](https://make.fun/bounty/news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/kombeltugumuda-gif/news-image-20261129-v2/reward.svg)](https://make.fun/bounty/news-image-20261129)

A one-page newspaper front page summing up Sunday 29 November 2026 in 37 dated stories: 14 illustrated cards (3 hero + 11 small) plus a numbered list, a UTC timeline, an IN NUMBERS row, a small world map, and a DATE CHECK box naming the near-miss stories from other days that were left out.

Every story happened or was first reported on 29 November 2026. Each card names its sources and carries a verification badge (CONFIRMED / OFFICIAL / REPORTED / CLAIM / ONGOING), explained in the footer legend. All 14 card illustrations and the world map are original editorial illustrations in one muted gouache style — no photos.

## How it is built

`poster/frontpage.html` is the front page; `poster/render.mjs` renders it to `entry.png` (1024×1024) in headless Chromium. `main.ts` (Node 22, standard library only) copies `entry.png` to the output directory, so both grader runs produce identical bytes.

## Visual QC

Rendered and read back at full size before submitting: all 14 cards show their illustration, headline, sources and verification badge; the world map is a real map with pins 1–14 on the right continents; the UTC strip, IN NUMBERS row, ALSO list, DATE CHECK box and footer badge legend all fit inside 1024×1024 with no overlapping text.

## Entry

- Competition: [news-image-20261129](https://make.fun/bounty/news-image-20261129)
- Program: `main.ts` → writes `entry.png` (1024×1024 PNG)
