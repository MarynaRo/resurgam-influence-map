# Resurgam influence and events map — project plan

Written 21 December 2026. Status: steps 0 to 3 are done (repository, article index, pilot data for the energy topic, pilot map page in English). Redesigned on 22 December 2026 in the style of the site, with dark mode. Next: the author's first review (step 4).

## 1. Goal

One interactive page that shows the content of resurgamhub.org as:

- events in chronological order, grouped by topic;
- influence between actors (who puts pressure on whom, and by what means);
- the same events and influence on a world map.

The page is an extra for the site. The author evaluates every part before it goes on the site.

## 2. Decisions already made

| Subject | Decision |
|---|---|
| Permission | The site owner allows us to use and change the materials. |
| Author's analysis | We record the author's conclusions as facts. No separate "interpretation" label. |
| Repository | New public repository under the GitHub account MarynaRo. |
| Review | The author opens a preview page and approves or comments in a GitHub checklist. |
| Integration | One standalone page. The site team embeds it or links to it. We do not touch the site's code. |
| Languages | All six site languages: English, Ukrainian, German, French, Spanish, Slovak. |
| First topic | Energy as influence in Central Europe (pilot). |

## 3. What the site gives us

From the sitemap (323 pages, each with a last-change date):

| Section in the address | Pages |
|---|---|
| /analytics/europe | 117 |
| /analytics/asia | 40 |
| /analytics (other) | 23 |
| /analytics/north-america | 21 |
| /analytics/africa | 6 |
| /analytics/south-america | 5 |
| /analytics/russia-belarus | 1 |
| /opinion (blogs and author pages) | 63 |
| /osint (research) | 19 |
| /youtube | 10 |
| Other (about, terms, ratings) | 18 |

Explainers and digests also live under /analytics. So there are about 210 articles, plus blogs and research.

## 4. The data

Four small tables, kept as plain data files in the repository. The page reads them directly.

| Table | One row is | Main fields |
|---|---|---|
| Articles | One article on the site | address, title, date, format, region, author, tags |
| Events | One thing that happened | date (or period), place, short text, topic, actors, source article |
| Actors | A country, person, organisation or company | name, type, country |
| Influence links | One arrow between two actors | from, to, means, start date, end date, short text, source article |

Rules:

- Every event and every link points to its source article. This also meets the site's rule about a visible, followable link to resurgamhub.org.
- "Means" comes from a fixed list: energy, money, sanctions, law, votes, diplomacy, media, military. The author can change this list in the first review. ("Sanctions" was added during the pilot, because it is a main means in the energy articles.)
- Topics come from the site's own tags (see site-analysis.md). The lanes of the timeline are countries.
- A date can be exact (3 December 2026), a month, or a planned future date (autumn 2027). Planned dates get a different shape on the timeline.
- Short texts are our own short sentences, not copied paragraphs.

## 5. The page

Three views of the same data, joined by one date.

| View | Shows | Interaction |
|---|---|---|
| Timeline | One lane per country, events as squares in time order | Click an event: text, actors, link to the article |
| World map | Countries as flag circles, influence as arrows between them, colour per means | Click a country, on its shape or on its circle: one panel with its arrows, its events and its articles |
| List | The same content as a table | Read, and follow the links to the articles |

Changed on 22 December 2026, after the first reader feedback:

- The view "Who influences whom" (circles and arrows without a map) is removed. Since the page shows only countries, it repeated the map. The map has the button "Show all arrows" for the whole picture.
- A country has one panel, whatever the reader clicks. It shows first what the map itself holds about the country, then every article of the site that mentions it.
- The date is set with the slider (Play uses it too) or with year and month lists that open with a click on the date.
- The page keeps its place when the date changes. Before, it could jump to the top.

Redesigned on 22 December 2026, so that the map can become a part of the site:

- The page has the look of resurgamhub.org: its font, colours, header, square buttons and titles with a bar, in light and in dark mode.
- It opens with one sentence, three stories and the live map. A reader chooses a story or "Explore the map".
- One map stays on the screen the whole time. The text column stands on the left; the strip below the map holds first the stories, then the five steps of a story, then the time control.
- The time control shows one square for each event since 2021. A hollow square means: only the year is known. Such an event counts at the end of its year. Planned events are never shown as events that happened.
- The European Union and Belgium are two different places in the data (`EU` and `BE`). Old links still work.
- Movement is used where it explains something: arrows, camera, shades, Play. It stops for readers who want no movement.
- The site can show the map in a frame. Dark mode and language then follow the site (`docs/embed.md`).
- The countries have four shades of one blue (chosen by the project owner from eight colour schemes). Light means the fewest articles and dark the most, in light and in dark mode. Before, the darkest colour stood for the fewest articles. Yellow marks only the country the reader chose.
- The flag of the European Union stands in the North Sea, a free place on the map. In Brussels it covered its neighbours, and its name lay on the British flag.
- The number of articles about the European Union is counted by the same rule as for every country: the title, the text and the tags of each article.
- On a phone a choice opens as a sheet. The first X folds the sheet away and keeps the country, so that its arrows and the date are seen together. The second X ends the choice.
- A step of a story can show its own date text (`date_text` in `data/stories.json`), for example "Since 2011", when the thing itself is older than the map.
- When a file does not load, the page says so. It never shows "0 articles" for a list that is missing.

- Filter: the kinds of influence. A country or a name is chosen with the search box or on the map.
- The time slider changes all three views together.
- A language switch for the six languages.
- The source "resurgamhub.org" is visible on the first screen.
- The page reflows for a narrow window and for a phone.
- Technology: plain HTML, CSS and JavaScript with one drawing library (D3). No server, no database. This keeps the embed simple: one line in the site.

## 6. Languages

Decided on 22 December 2026, after the first reader feedback.

**The map is the same in every language.** The events, the influence links and the stories are our own data. They do not depend on which articles the site has translated. A missing translation never hides anything.

| Part | Rule |
|---|---|
| Interface words (buttons, filters, topic names) | Translated once into the six languages |
| Event, link and story texts | Written in English first. After the author approves the English text: Ukrainian first, then German, French, Spanish and Slovak. This way he does not review the same thing six times |
| A text that is not translated yet | Shown in English with a small mark. Never hidden |
| Article links | Go to the reader's language when the site has that version, else to the English article with the note "(in English)". Every article has an English version |
| Which language the reader gets | The site page that shows the map tells it: `?lang=de` in the address of the map. A list on the map is the backup; it is also the way for the stand-alone page and the download |
| Missing translations | `docs/missing-translations.md` lists the articles that the map uses and the languages they miss, most used first. It is for the site team |

- Counted in step 1: of 221 articles: English 221, Ukrainian 219, Spanish 164, German 155, French 130, Slovak 97. Only 76 exist in all six languages.
- The address of a language version is `resurgamhub.org/<language>/<path>`. English has no language part. The language codes are those of the site: `ua`, `de`, `fr`, `es`, `sk`.
- Built now: the link rule, the `?lang=` address and the list "Articles in" on the page. The texts of the page are still English only.
- Not built yet: the translated interface and texts (step 5), and article titles in other languages (the article list has English titles only).
- Open question for the author: show small language tags (EN · UA · DE …) next to each article in the details panel on a wide screen? Not built unless he wants it.

## 7. Review by the author

For every batch:

1. I publish the batch to the preview page (GitHub Pages of the repository).
2. I open one GitHub checklist for the batch. It lists the events and the influence links in plain words, each with a tick box.
3. The author ticks what is right and writes a comment where something is wrong.
4. I correct. A batch goes into the "approved" data only when every box is ticked.

The embed for the site reads only approved data. The preview page shows approved and waiting data, with waiting items marked.

## 8. Steps

| Step | Work | Done when |
|---|---|---|
| 0. Setup | Create the public repository, README with source and permission note, turn on the preview page | The empty preview link opens |
| 1. Article index | Script reads the sitemap and each article's title, date, format, region, author, tags. Counts language versions | Articles table is complete and counts match the sitemap |
| 2. Pilot data | I read the energy articles and write events, actors and links in English | Pilot tables are filled, each row has a source |
| 3. Pilot page | World map, timeline, list, slider, filters, English only | Works in a wide and a narrow window, no errors |
| 4. First review | Checklist 1 to the author: the pilot data, the list of means, the look | All boxes ticked |
| 5. Languages | Interface in six languages. Pilot texts in Ukrainian first, then in the other four | The language of the site page sets the language of the map; a text without translation shows in English |
| 6. More topics | One topic per batch, each with its own checklist, newest articles first | All topics approved |
| 7. Handover | Embed line and short instruction for the site team (written: `docs/embed.md`, tested inside a test page) | The map shows inside a page of the site |
| 8. Upkeep | The script finds new and changed articles from the sitemap dates. New batch, new checklist | Written routine in the README |

Steps 2 and 3 can run at the same time.

## 9. Open points and risks

| Point | Why it matters | Proposal |
|---|---|---|
| Written permission | The site's terms ask for written permission above 1,500 characters of text. The repository is public | One sentence from the owner in the README, with his name |
| Public from day one | Data that the author has not yet approved is visible to everybody | Decided: waiting data stays in the `review` branch; `main` holds only approved data |
| Author's GitHub account | The checklist needs an account to tick boxes | Ask him; if he has none, you pass his comments on |
| Reading about 300 pages | Load on the site | Slow, polite reading; one pass, then only changed pages |
| Volume | About 210 articles with perhaps 10 to 15 events each means 2,000 to 3,000 events | Batches per topic; the page must stay fast with filters |
| Six languages | Proper names and transliteration differ per language | Take names from the site's own language versions where they exist |
| Old articles | Events in old articles may have a later outcome | Link events that follow each other; newest article wins |
