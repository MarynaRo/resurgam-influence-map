# Resurgam influence and events map — project plan

Written 21 December 2026. Status: steps 0 to 3 are done (repository, article index, pilot data for the energy topic, pilot map page in English). Next: the author's first review (step 4).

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
- Topics come from the site's own tags, grouped into about 7 lanes (see site-analysis.md).
- A date can be exact (3 December 2026), a month, or a planned future date (autumn 2027). Planned dates get a different shape on the timeline.
- Short texts are our own short sentences, not copied paragraphs.

## 5. The page

Three views of the same data, joined by one time slider.

| View | Shows | Interaction |
|---|---|---|
| Timeline | One lane per topic, events as points in time order | Click an event: text, actors, link to the article |
| Network | Actors as points, influence as arrows, colour per means | Click an actor: its events and arrows |
| World map | Events on countries, arrows between countries | Click a country: its events |

- Filters: topic, country, actor, means, format.
- The time slider changes all three views together.
- A language switch for the six languages.
- The source "resurgamhub.org" is visible on the first screen.
- The page reflows for a narrow window and for a phone.
- Technology: plain HTML, CSS and JavaScript with one drawing library (D3). No server, no database. This keeps the embed simple: one line in the site.

## 6. Languages

- Interface words (buttons, filters, topic names): translated once into six languages.
- Event and link texts: written in English first. Translated into the other five languages only after the author approves the English content. This way he does not review the same thing six times.
- Article links go to the same-language version of the article when it exists.
- Counted in step 1: not every article exists in every language. Of 221 articles: English 221, Ukrainian 219, Spanish 164, German 155, French 130, Slovak 97. Where a language version is missing, the link goes to the English article.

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
| 3. Pilot page | Timeline, network, world map, slider, filters, English only | Works in a wide and a narrow window, no errors |
| 4. First review | Checklist 1 to the author: the pilot data, the list of means, the topic lanes, the look | All boxes ticked |
| 5. Languages | Interface in six languages, pilot texts translated | Language switch works for the pilot |
| 6. More topics | One topic per batch, each with its own checklist, newest articles first | All topics approved |
| 7. Handover | Embed line and short instruction for the site team | The map shows inside a test page |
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
