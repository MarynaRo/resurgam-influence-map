# Resurgam influence and events map

An interactive map of influence and events, in chronological order and by topic, built from the articles of [resurgamhub.org](https://resurgamhub.org) — International information and analytical community Resurgam.

**Status:** pilot. The map is built and waits for the author's approval. It lives in the `review` branch; this `main` branch gets it after the approval.

## Open the map

### ▶ [Open the map in your browser](https://marynaro.github.io/resurgam-influence-map/review/)

Nothing to install. It works on a computer and on a phone.

| Other ways | Where |
|---|---|
| Download the map as one file. Open it with a double click; it needs no installation and no internet | [resurgam-influence-map.html](https://github.com/MarynaRo/resurgam-influence-map/releases/download/review-download/resurgam-influence-map.html) |
| All project files as a ZIP | [review branch](https://github.com/MarynaRo/resurgam-influence-map/archive/refs/heads/review.zip) |

This is the **review version**: the content waits for the author's approval.

## Source and permission

All content comes from [resurgamhub.org](https://resurgamhub.org). The materials are used and adapted with the permission of the site owner. Every event and every influence link on the map points to its source article.

## How the work is checked

Nothing goes on the site before the author has evaluated it.

| Branch | Holds | Preview address |
|---|---|---|
| `main` | Data and pages the author has approved | https://marynaro.github.io/resurgam-influence-map/ |
| `review` | New data waiting for the author | https://marynaro.github.io/resurgam-influence-map/review/ |

For each batch the author gets one checklist (a GitHub issue) in plain words. A batch moves from `review` to `main` only when every box is ticked.

## What is in this repository

| Path | What |
|---|---|
| `PLAN.md` | The project plan |
| `site-analysis.md` | First analysis of the site |
| `scripts/build_index.py` | Makes the list of all articles |
| `data/articles.json` | The list of articles: title, date, format, region, tags, author, languages |
| `index.html` | The preview page |

## Languages

English, Ukrainian, German, French, Spanish, Slovak. Texts are written in English first and translated after approval.
