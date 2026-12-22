# Resurgam influence and events map

An interactive map of influence and events, in chronological order and by topic, built from the articles of [resurgamhub.org](https://resurgamhub.org) — International information and analytical community Resurgam.

**Status:** pilot. The map page and the first topic (energy) are in the `review` branch, waiting for the author.

## Open the map

### ▶ [Open the map in your browser](https://marynaro.github.io/resurgam-influence-map/review/)

Nothing to install. It works on a computer and on a phone.

| Other ways | Where |
|---|---|
| Download the map as one file. Open it with a double click; it needs no installation and no internet | [resurgam-influence-map.html](https://github.com/MarynaRo/resurgam-influence-map/releases/download/review-download/resurgam-influence-map.html) |
| All project files as a ZIP | [review branch](https://github.com/MarynaRo/resurgam-influence-map/archive/refs/heads/review.zip) |

This is the **review version**: the content waits for the author's approval.

The one-file copy is made automatically after each change of the `review` branch (`.github/workflows/download.yml`). To make it on your own computer: `python scripts/build_offline.py`. With `--online <address of the map>` the button "Copy link" in that copy gives links to the online map; without it the button is not shown. The files in the ZIP need a web server to run; the one-file copy does not.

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
| `index.html` | The frame of the map page: header, map, text column, time control |
| `assets/map.css` | All styles. The colours and the font of the site are at the top |
| `assets/map.js` | All behaviour, in 20 numbered parts |
| `assets/logo.svg` | The logo of Resurgam, used with the permission of the site owner |
| `docs/embed.md` | For the site team: how to put the map on resurgamhub.org, with a ready component |
| `data/pilot-energy/` | Pilot topic "Energy as influence": one file per article with its events and influence links |
| `data/events.json`, `links.json`, `actors.json` | The merged data that the map page reads |
| `docs/checklist-pilot-energy.md` | The review list for the author |
| `scripts/build_data.py` | Checks the topic files and makes the merged data and the review list |
| `data/countries.json` | Every country that the articles mention (173) and the European Union, with the articles for each. Made by `scripts/build_countries.py` |
| `data/stories.json` | Guided stories for new readers (3). Checked by `scripts/build_stories.py`, which also writes `docs/checklist-stories.md` for the author |
| `docs/missing-translations.md` | For the site team: the articles that the map uses and the languages they miss, most used first. Made by `scripts/build_translation_gaps.py` |
| `scripts/build_offline.py` | Makes the download copy: one HTML file with the page, the data, the libraries, the font and the flags inside |
| `docs/download-notes.md` | The text shown next to the download on GitHub |
| `vendor/` | D3 (ISC licence) and country shapes from Natural Earth (public domain), so the page needs no outside server. `vendor/flags/` holds 26 flags from [flag-icons](https://github.com/lipis/flag-icons) 7.9.0 (MIT licence, text in `vendor/flags/LICENSE`); four with very detailed drawings (Spain, Croatia, Moldova, Serbia) are small pictures made from them. `vendor/fonts/` holds Manrope, the font of the site (SIL Open Font License, text in `vendor/fonts/LICENSE`). Crimea is drawn as part of Ukraine (borders of 1991): the page moves it when it loads, the map file is unchanged |

## The look

The page follows resurgamhub.org: black header, Manrope, yellow `#FFD500`, square corners, titles in capitals with a thick bar, and the site's light and dark mode. The countries have four shades of one blue, up to the blue of the logo `#0069B4`: the shade shows how many articles speak about a country. A chosen country turns yellow. In the site's frame the map hides its own header and takes light or dark from the site (`docs/embed.md`). Movement shows meaning: arrows draw themselves from the one who has influence to the one who receives it, and the map moves to the place the text speaks about. Readers who chose "reduce motion" in their system get the same content without movement.

To work on the page: start a small web server in this folder, for example `python -m http.server 8770`, and open `http://localhost:8770`.

## Languages

English, Ukrainian, German, French, Spanish, Slovak. Texts are written in English first and translated after approval: Ukrainian first, then the other four.

The map is the same in every language: a missing translation never hides anything. The article links already follow the reader's language. Add `?lang=ua` (or `de`, `fr`, `es`, `sk`) to the address of the map, or choose it in the list "Articles in" on the page. Where the site has no version of an article in that language, the link opens the English article with the note "(in English)". The full rules are in `PLAN.md`, section 6.
