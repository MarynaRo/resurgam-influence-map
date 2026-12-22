# How to put the map on resurgamhub.org

For the site team. The map is one page. The site shows it in a frame (`iframe`). Nothing on the site needs to change, except the one page that shows the map.

## The short way

```html
<iframe
  src="https://marynaro.github.io/resurgam-influence-map/?embed=1&lang=en&theme=light"
  title="Resurgam influence and events map"
  allow="clipboard-write"
  style="width:100%; height:calc(100dvh - 66px); min-height:640px; border:0; display:block"></iframe>
```

- `66px` is the height of the site's header. The map fills the frame, whatever its size.
- Give the frame the full width of the page. From 960 px the map shows text and map side by side. Below that it puts them one under the other, and below 640 px it is the phone version.
- `allow="clipboard-write"` lets the button "Copy link" work.

To show the version that still waits for the author, use `/resurgam-influence-map/review/` in the address.

## What the address can say

| Part | Values | What it does |
|---|---|---|
| `embed` | `1` or `0` | `1` hides the map's own black header. Inside a frame this is the default |
| `theme` | `dark`, `light` | The mode at the start. Without it the map follows the system of the reader |
| `lang` | `en`, `ua`, `de`, `fr`, `es`, `sk` | The language of the article links. Where an article has no such version, the link opens the English one with "(in English)" |
| `page` | the address of the site page that shows the map | "Copy link" then gives a link to that site page. Accepted are addresses on resurgamhub.org and on the map's own address. So a site on `localhost` with the map from another address gets the address of the map itself |
| after `#` | for example `#date=2026-05&sel=country:SK` | Opens the map at one place. The map writes this part itself |

## The full way (Next.js)

With this component the map changes with the site's dark mode and language without loading again, and a link to the site page can open one place on the map.

```jsx
"use client";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";

const ORIGIN = "https://marynaro.github.io";
const PATH = "/resurgam-influence-map/";

export default function InfluenceMap({ lang = "en" }) {
  const frame = useRef(null);
  const { resolvedTheme } = useTheme();
  const [src, setSrc] = useState();
  const now = useRef({});
  now.current = { theme: resolvedTheme, lang };
  const ready = useRef(false); // the map listens only after its message "ready"
  const send = (message) => {
    if (ready.current) frame.current?.contentWindow?.postMessage({ to: "resurgam-map", v: 1, ...message }, ORIGIN);
  };

  useEffect(() => {
    const listen = (e) => {
      if (e.origin !== ORIGIN || e.source !== frame.current?.contentWindow || e.data?.from !== "resurgam-map") return;
      if (e.data.type === "ready") {
        ready.current = true;
        send({ type: "theme", theme: now.current.theme });
        // A copied link can carry its own language for the articles. Then the map keeps that one.
        if (!/[#&]lang=/.test(window.location.hash)) send({ type: "lang", lang: now.current.lang });
        // A link that was clicked while the map was still loading.
        send({ type: "state", hash: window.location.hash.slice(1) });
      }
      if (e.data.type === "state") {
        const { pathname, search } = window.location;
        window.history.replaceState(window.history.state, "", pathname + search + (e.data.hash ? "#" + e.data.hash : ""));
      }
    };
    // Another link to a place on the map, while this page is already open.
    const open = () => send({ type: "state", hash: window.location.hash.slice(1) });
    window.addEventListener("message", listen);
    window.addEventListener("hashchange", open);
    // The address is set once. Later changes go by message, so the map does not load again.
    const dark = document.documentElement.classList.contains("dark");
    const query = new URLSearchParams({
      embed: "1", lang, theme: dark ? "dark" : "light",
      page: window.location.origin + window.location.pathname,
    });
    setSrc(`${ORIGIN}${PATH}?${query}${window.location.hash}`);
    return () => {
      window.removeEventListener("message", listen);
      window.removeEventListener("hashchange", open);
    };
  }, []);

  useEffect(() => { if (resolvedTheme) send({ type: "theme", theme: resolvedTheme }); }, [resolvedTheme]);
  useEffect(() => { send({ type: "lang", lang }); }, [lang]);

  return (
    <iframe ref={frame} src={src} title="Resurgam influence and events map" allow="clipboard-write"
      style={{ width: "100%", height: "calc(100dvh - 66px)", minHeight: 640, border: 0, display: "block" }} />
  );
}
```

Links on the site to one place on the map should be plain links (`<a href="#date=2026-05&sel=country:SK">`), because `next/link` changes the address without telling the page.

The messages:

| Direction | Message | Meaning |
|---|---|---|
| map → site | `{from: "resurgam-map", v: 1, type: "ready"}` | The map is on the screen and listens |
| map → site | `{from: "resurgam-map", v: 1, type: "state", hash}` | The reader changed something. `hash` is the part after `#` |
| site → map | `{to: "resurgam-map", v: 1, type: "theme", theme}` | `dark` or `light` |
| site → map | `{to: "resurgam-map", v: 1, type: "lang", lang}` | One of the six languages |
| site → map | `{to: "resurgam-map", v: 1, type: "state", hash}` | Open this place |

The map listens only to `https://resurgamhub.org`, `https://www.resurgamhub.org`, `http://localhost:3000` (for work on the site) and its own address. The list is `FRIENDS` in `assets/map.js`.

## Hosting the map on the site itself

Copy these to one folder of the site, for example `public/influence-map/`: `index.html`, `assets/`, `data/`, `vendor/`. There is no build step, no database and no outside server.

- **Address.** Use the full address of the file: `/influence-map/index.html`. In the component set `PATH = "/influence-map/index.html"` and `ORIGIN` to the address of the site, for example `https://resurgamhub.org`. An address without `index.html` can give "not found" or a page without styles.
- **Content security policy**, if the site has one. The page that shows the frame must allow the map's address in `frame-src`. The map's own page needs:

  ```
  default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'self'
  ```
- **Frames must be allowed.** The folder of the map must not send `X-Frame-Options: DENY`. The browser would then show an empty frame.

If the frame has the same address as the site, the map also reads the site's own choice of dark mode (`localStorage`, name `theme`), as the site does.

## How it behaves inside the page

- The wheel moves the page, not the map. Over a long text it first moves the text, and at its end the page. After a click on the map the wheel zooms the map, until the pointer leaves it.
- On a phone one finger moves the page and two fingers move the map.
- The browser's Back button belongs to the site: the map adds no steps to it.
- Moving parts stop for readers who chose "reduce motion" in their system.

## Colours and font

The map uses the site's own values: Manrope, yellow `#FFD500`, black header, `#F0EEEA` and `#383838` for bands, `#222222` for the dark page. The countries have shades of the blue of the logo, `#0069B4`. All values are together at the top of `assets/map.css`, part 2. For small labels the site uses SF Pro. That font belongs to Apple and is not in this public repository; the map uses Manrope there. A frame does not get the fonts of the page around it. If the map is hosted on the site and the site may use the font, add an `@font-face` with the name `sfProDisplayFont` to the map's own `assets/map.css`; the map then uses it.
