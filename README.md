# Earth Science Lab

**Change the conditions. See how Earth responds.**

Free interactive earth science simulations for students aged about 10–16 and their teachers, at
[earthsciencelab.org](https://earthsciencelab.org). From the makers of
[Interactive Periodic Table](https://interactiveperiodictable.net/).

The first lab is the **Earthquake Epicenter Finder** (`/tools/earthquake-epicenter/`): read three synthetic
seismograms, measure each S–P lag, turn it into a distance (lag × 8.4 km) and triangulate the epicenter.
It has Guided, Challenge (three scored quakes, shareable by link) and Explore modes, a printable worksheet
and a teacher answer key.

The second lab is the **Plate Tectonics Explorer** (`/tools/plate-tectonics/`): animated cross-sections of
all six plate-boundary types with earthquake depths, volcanoes and landforms, a rate × time calculator and a
challenge mode, plus its own worksheet and answer key.

The third lab is the **Contour Map Playground** (`/tools/contour-map/`): sculpt a landscape beside its live
contour map and a shaded relief or 3D view, switch the contour interval and sea level, overlay index lines,
steep slopes and the V-rule, draw cross-sections and try map-reading challenges. Sculpted landscapes are kept in
the browser (`contourSculpt` in local storage); everything else travels in the share link.

The fourth lab is the **River Erosion Sandbox** (`/tools/river-erosion/`): a virtual stream table where students set
the slope, water flow, sediment size and supply, then watch the channel erode, point bars grow and a delta build,
with an interactive Hjulström diagram explaining which grains are eroded, carried or dropped.

The fifth lab is the **Water Cycle Explorer** (`/tools/water-cycle/`): students follow one droplet between ten
reservoirs by choice or by seeded chance, adding up typical residence times, see USGS reservoir volumes as zoom
bars, and try colder or warmer climates or switch off the sun or gravity.

The sixth lab is the **Rock Cycle Builder** (`/tools/rock-cycle/`): students melt, cool, weather, deposit, cement,
metamorphose and uplift material through 21 real rocks, with only geologically sound changes allowed and the depth,
temperature, time and energy source shown for each step.

The seventh lab is the **Rock Layers Lab** (`/tools/rock-layers/`), in two linked parts. In part 1 students put the
layers, faults, intrusions, tilting and erosion surfaces of five cross-sections in order (relative dating), and the
lab answers a wrong order with the evidence to look at and the rule behind it. Part 2 is a radioactive decay model
for five parent → daughter pairs. Each cross-section has dated igneous rocks, which students use to bracket the age
of a layer, a fault or an erosion surface.

The eighth lab is the **Plate Boundaries Map** (`/tools/plate-map/`): a world map of 15 plates and the boundaries
between them, colored by type, with layers for example earthquakes and volcanoes, close-ups of ten regions (the
Ring of Fire view crosses the 180° line), details for every line and marker, links to the matching cross-section
in the Plate Tectonics Explorer, and a challenge mode. Its boundaries are a simplified hand-drawn sketch; see
[Map data, sources and licenses](#map-data-sources-and-licenses).

`/tools/` lists every lab (from `src/lib/labs.mjs`), and lab pages sit under **Labs** in the menu and breadcrumbs.
Pages that say how many labs there are (the home page, the Labs hub and its title, About, For teachers) take the
word from `labCount` in `src/lib/labs.mjs`; `public/llms.txt` is hand-written, and `tests/config.test.mjs` fails if
its count or its list of labs and activities falls behind.

Static site: Astro 5, `@astrojs/sitemap`, vanilla TypeScript islands, no framework runtime.

## Local development

Requires Node 22 (see `.nvmrc`).

```sh
npm ci
npm run dev        # http://localhost:4321
npm test           # model, share-link, worksheet, config and waitlist tests (node --test; the waitlist tests build twice into temp folders)
npm run build      # writes dist/
npm run check      # checks dist/: unique titles and H1s, valid JSON-LD, local links, answer keys and activities noindex and out of the sitemap (except the earthquake-epicenter activity, which earns its own clicks)
npm run preview    # serves dist/
npm run cutaway    # redraws public/cutaway.svg and src/lib/cutaway.json, the home page's cross-section (only after changing the script)
npm run og-image   # re-renders public/og-image.png (1200×630) from the cutaway with Playwright
npm run map-land   # re-generates src/lib/plate-map-land.mjs from the world-atlas package (only after changing the script)
```

`npm run og-image` uses an installed Playwright and Chromium (`npx playwright install chromium`); point
`PLAYWRIGHT_MODULE` and `CHROMIUM_PATH` at another install if needed.

## Project layout

| Path | What it is |
| --- | --- |
| `src/lib/seismology.mjs` | The model: wave speeds, lag ↔ distance, least-squares trilateration, error triangle, local magnitude, seeded scenarios |
| `src/lib/seismogram.mjs` | Synthetic seismogram traces and drawing geometry, shared by the server and the browser |
| `src/lib/share-state.mjs` | Share-link parsing and serializing (`?mode=challenge&seed=4821&snap=0`, `?mode=explore&x=320&y=150&m=5.2`) |
| `src/lib/activities.mjs` | Worksheet and answer-key content; every printed number is computed from the model and checked by tests |
| `src/scripts/epicenter.ts` | The finder's interactive code |
| `src/lib/plates.mjs` | Plate tectonics model: boundary facts, rate × time and seafloor-age math, deterministic cross-section geometry |
| `src/lib/activities/plate-tectonics.mjs` | The plate boundaries worksheet and answer key (imported by `activities.mjs`) |
| `src/components/plates/` | The explorer's cross-section, map inset, styles and interactive code (`explorer.ts`) |
| `src/lib/terrain.mjs` | Contour map model: preset landscapes as height grids, sculpting brushes, sampling, river paths and cross-section profiles |
| `src/lib/contours.mjs` | Marching-squares contour lines for any interval and sea level |
| `src/lib/relief.mjs` | Landscape colors: a color-by-height tint times hillshade, with water below sea level |
| `src/lib/contour-svg.mjs` | Map SVG (contours, index lines, steep-slope and V-rule overlays, marks), shared by the server and the browser |
| `src/lib/contour-share.mjs` | Contour share-link parsing and serializing (`?preset=river&ci=20&ov=index,vrule`, `?mode=challenge`) |
| `src/lib/contour-challenges.mjs` | The eight Match & Read challenge questions, each answer worked out from the model |
| `src/lib/activities/contour-map.mjs` | The contour map worksheet and answer key (imported by `activities.mjs`) |
| `src/components/contour/`, `src/scripts/contour.ts`, `src/styles/contour.css` | The playground's markup, interactive code and styles |
| `src/lib/river.mjs` | River model: Hjulström-style erosion and settling thresholds, Manning water speed, a sediment budget with slumping banks, share links and the Challenge questions |
| `src/lib/river-svg.mjs` | Stream table plan view, side view and Hjulström diagram SVG, shared by the server and the browser |
| `src/lib/activities/river-erosion.mjs` | The erosion and deposition worksheet and answer key (imported by `activities.mjs`) |
| `src/components/river/` | The sandbox's markup, interactive code (`sandbox.ts`), styles and answer-key figure |
| `src/lib/water-cycle.mjs` | Water cycle model: USGS reservoir volumes, typical residence times, every move with its process, driver and chance, climate shifts, seeded chance, share links, scene geometry, zoom bars and the challenge questions |
| `src/lib/activities/water-cycle.mjs` | The water cycle journey worksheet and answer key (chance code 10), imported by `activities.mjs` |
| `src/components/water/` | The explorer's markup (`WaterExplorer.astro`), interactive code (`explorer.ts`) and styles (`water.css`) |
| `src/lib/rock-cycle.mjs` | Rock cycle model: 21 rocks plus magma, sediment and layers, seven processes with only sound changes, conditions (temperature, depth, pressure, time, energy), shortest-route search and challenge questions |
| `src/lib/rock-view.mjs` | Seeded original rock textures, the crust cross-section with the journey, the rock cycle diagram, and the card, conditions and journey HTML, shared by the server and the browser |
| `src/lib/rock-share.mjs` | Rock cycle share links (`?start=granite&steps=up.we.dm.cc.h1`, `?mode=challenge`) with friendly fallback notes |
| `src/lib/activities/rock-cycle.mjs` | The rock cycle journey worksheet and answer key (imported by `activities.mjs`) |
| `src/components/rock/` | The builder's markup (`RockBuilder.astro`), interactive code (`builder.ts`) and styles (`rock.css`) |
| `src/lib/rock-layers.mjs` | Rock layers model: half-life maths both ways for five isotope pairs and which ages each method suits; the five cross-sections written as their own histories, the evidence worked out from each history, the order check, dated rocks and the bracketing questions |
| `src/lib/rock-layers-view.mjs` | Cross-section geometry (lay down, tilt, erode, fault and intrude polygons, then place the labels), the decay curve, the box of atoms and the lab's shared markup, used by the server and the browser |
| `src/lib/rock-layers-share.mjs` | Rock layers share links (`?part=layers&section=tilted`, `?part=decay&iso=k40&left=25`) with friendly fallback notes |
| `src/lib/activities/rock-layers.mjs` | The relative and radiometric dating worksheet and answer key (imported by `activities.mjs`) |
| `src/components/layers/` | The lab's markup (`LayersLab.astro`), interactive code (`lab.ts`) and styles (`layers.css`) |
| `src/lib/plate-map.mjs` | Plate map model: the 15 plates, the hand-built boundary lines with their kind and type, the earthquake and volcano examples, great-circle distances and the nearest boundary to each example, regions, share links and the challenge questions |
| `src/lib/plate-map-land.mjs` | Generated land outlines (Natural Earth 1:50m, simplified). Do not edit; run `npm run map-land` |
| `scripts/plate-map-land.mjs` | Builds the land outlines from `world-atlas` (a development dependency): decodes the TopoJSON, simplifies each outline and drops small islands |
| `src/lib/plate-map-view.mjs` | The map SVG (a plain latitude–longitude grid, with the land drawn three times so that close-ups can cross the 180° line), view boxes for regions and the lab's shared markup |
| `src/lib/activities/plate-map.mjs` | The plate boundaries map worksheet and answer key (imported by `activities.mjs`) |
| `src/components/platemap/` | The map's markup (`PlateMapLab.astro`), interactive code (`map.ts`) and styles (`platemap.css`) |
| `scripts/cutaway.mjs` | Draws the home page's geologic cutaway: folds, faults, rock symbols, the volcano and the river, all computed. Writes `public/cutaway.svg` and `src/lib/cutaway.json` (where each lab sits in the picture) |
| `src/styles/global.css` | Page styles: colors, type, buttons, the lab title band, reading sections, worksheets and print |
| `src/styles/units.css` | One map unit per lab: its period color (International Chronostratigraphic Chart) and rock symbol, set by `data-unit="<lab slug>"` |
| `src/styles/tool.css` | The frame every lab shares: bar, mode switch, choice buttons, panels, fields and challenge answers. `src/styles/epicenter.css` adds the finder's own parts |
| `src/components/LabBand.astro`, `src/components/LabAbout.astro` | A lab page's title band with the teacher buttons, and the introduction under the lab |
| `public/fonts/` | Besley (headings) and National Park (everything else), both under the SIL Open Font License, served from this site |
| `src/lib/labs.mjs` | Every lab in menu order: name, menu section, topic and blurb for the Labs hub and the home page, plus `labCount`, the number of labs as a word |
| `src/lib/site.mjs` | Site name, URL, contact address and the Google Analytics ID |
| `src/lib/waitlist.mjs` | Teacher plan waitlist: reads the two `PUBLIC_*` settings, the form's choices, result messages and the prompt's 30-day dismissal |
| `src/components/TeacherPlan.astro` | The `#teacher-plan` section of `/teachers/`: pitch, waitlist form and the Turnstile script (only there) |
| `src/components/SharePrompt.astro` | The small "join the list" note shown after a Share to Google Classroom click |
| `src/lib/ads.mjs` | Adsterra keys (empty: no ads) |
| `src/lib/learning-apps.mjs` | Sister apps shown in the footer and on the home page |
| `src/components/NextLabs.astro` | "Keep going" links placed right after a lab, so a class that finishes one has an obvious next one (used on the Plate Tectonics Explorer) |
| `src/components/LinkSnippet.astro` | Ready-made link code with a Copy button, for teachers to paste into a class website; it points at the page's canonical URL (used on the Plate Tectonics Explorer) |

## Teacher plan waitlist

`/teachers/` can carry a **Teacher plan** section (`#teacher-plan`): a short pitch for a planned paid plan for teachers
and schools (the labs stay free for students) and a form to join the waitlist. Signups go to the `/api/waitlist` route
of the classroomlabs.org Worker, which the lab sites share. Two build-time variables switch it on (see `.env.example`):

| Variable | Value |
| --- | --- |
| `PUBLIC_WAITLIST_ENDPOINT` | `https://classroomlabs.org/api/waitlist` once the service is live |
| `PUBLIC_TURNSTILE_SITE_KEY` | The Cloudflare Turnstile site key for the widget (public; the secret stays in the Worker) |

Set them in `.env` locally, or as build variables in Cloudflare (Workers & Pages → the project → Settings → Build →
Variables and secrets), then rebuild. **While either is empty nothing renders**: no section, no Turnstile script, no
prompt, and the privacy page keeps its "we never ask for email addresses" wording. So the code can be merged before the
service exists.

Once both are set:

- The form has email, role, subjects, grades, interests, "does your school buy software for teachers?", an unticked
  consent checkbox linking the privacy page, a hidden honeypot (`website`), the Turnstile widget and hidden `site`
  (`earthsciencelab.org`), `source` and `return` (`https://earthsciencelab.org/teachers/#teacher-plan`) fields.
- Without JavaScript the form posts natively and the service 303s back with `?waitlist=ok` (or an error code); a
  small script shows the matching message. With JavaScript it is sent with `fetch` as JSON, the button is disabled
  while sending, and the result is shown and focused in a live region (entered values are kept on errors).
- Turnstile's script (`challenges.cloudflare.com`) loads only on `/teachers/`; student pages never get the form or
  the script. `public/_headers` sets no Content-Security-Policy, so nothing needs allowing there.
- After a Share to Google Classroom click on any page, a dismissible note links to
  `/teachers/?source=after_share#teacher-plan`; the teachers page copies `source` into the form. Dismissing or
  following it hides it for 30 days (`waitlistPromptDismissed` in local storage).
- `/privacy/` adds its **Teacher plan waitlist** paragraph (what is stored, Cloudflare, 12-month deletion, Turnstile)
  and lists the prompt's storage key.

`tests/waitlist.test.mjs` checks the helpers and builds the site twice into temporary folders, with the variables
empty and with test values, to check the teachers page, the student pages and the privacy page in both states.

## Indexing

`src/lib/indexing.mjs` lists the pages that are `noindex, follow` and out of the sitemap: the 404 page, teacher
answer keys and the printable activities (`/tools/<lab>/activity/`). The layout defaults its robots tag from it and
`astro.config.mjs` filters the sitemap with it. The activities are blank one-page worksheets of 287–386 words, the
same kind of page the Biology Lab keeps out of its index, so the lab each one belongs to is the page that ranks;
teachers reach them from the lab, the Labs hub, the home page and `/teachers/`. `public/llms.txt` still lists them
for AI assistants.

`tests/site.test.mjs` checks the built `dist/` (it is skipped until a build exists): the sitemap lists exactly the
indexable pages, robots tags follow `src/lib/indexing.mjs`, canonicals are self-referencing, internal links resolve
with trailing slashes and nothing uses `http://`, every indexable page is within two clicks of the home page, the
home page and `/tools/` link every lab, and titles (≤ 65 characters, the layout's limit) and descriptions (120–160)
fit search snippets.

A new lab is linked from the home page and `/tools/` and listed in the sitemap as soon as it is built; Google can
still report it as “URL is unknown” for a while (the Rock Layers Lab and Plate Boundaries Map, added on
10 November 2026, were inspected on 16 November).

## Deploy (Cloudflare Workers static assets)

1. In the Cloudflare dashboard: **Workers & Pages → Create → Import a repository**, and pick this repository.
2. Build command: `npm run build`. Deploy command: `npx wrangler deploy`. `wrangler.jsonc` serves `./dist`
   with trailing-slash URLs and `404.html` for missing pages.
3. Add the custom domain **earthsciencelab.org** to the Worker (Settings → Domains & Routes). If you also own
   earthsciencelab.net, add a redirect rule sending it to `https://earthsciencelab.org` with a 301.
4. On the zone: turn on **SSL/TLS → Edge Certificates → Always Use HTTPS**, and **Caching → Configuration →
   Crawler Hints**.
5. After launch, add the site to Google Search Console and Bing Webmaster Tools and submit
   `https://earthsciencelab.org/sitemap-index.xml`.

`public/_headers` sets security headers and long caching for `/_astro/*`. It sends
`Strict-Transport-Security: max-age=31536000; includeSubDomains` on every response, so browsers that have visited
once always use HTTPS. A static site cannot redirect by scheme itself: the `http://` URLs that showed up in Search
Console go away only while **Always Use HTTPS** (step 4) is on in the Cloudflare dashboard, so check that it is.
Do not add host- or scheme-based rules to a `_redirects` file; Workers static assets rejects them.

## Google Analytics 4

The measurement ID lives in `src/lib/site.mjs` (currently `G-JE3DTV9N7R`):

```js
analyticsId: 'G-JE3DTV9N7R',
```

While it is empty, no Google tag is rendered and no cookies are set, so the cookie banner and the footer's
**Cookie settings** button are left out too. Google Consent Mode defaults (`ConsentDefaults.astro`) always
run: storage is denied by default in the EEA, UK and Switzerland and granted elsewhere. As soon as an ID is
set, the tag loads, visitors in those regions see the banner (Accept / Reject, remembered for 180 days), and
the privacy page's wording switches to match. Update the privacy page's date when you do.

Events sent with `track()` (`src/lib/analytics.ts`, a no-op without a Google tag):

| Event | When | Parameters |
| --- | --- | --- |
| `epicenter_solved` | Reveal the epicenter (Guided or Challenge) | `mode`, `error_km` |
| `epicenter_challenge_complete` | Third quake of a challenge revealed | `score` (0–300), `seed` |
| `plates_explore` | Change boundary type or plates in the explorer (debounced) | `type`, `plates` |
| `plates_challenge_complete` | Last plate-boundary challenge answered | `score`, `total` |
| `contour_edit` | Sculpting the landscape (debounced) | `preset` |
| `contour_profile_drawn` | A cross-section line is drawn | `preset`, `how` |
| `contour_challenge_complete` | Last contour challenge answered | `score` |
| `river_explore` | Change the sandbox settings (debounced) | `slope`, `flow`, `grain`, `supply` |
| `river_run_complete` | A run reaches 20 minutes | `slope`, `flow`, `grain`, `supply`, `delta_cm`, `eroded_cm3` |
| `river_challenge_complete` | Last river challenge answered | `score`, `total` |
| `water_explore` | Change the climate, switches or view (debounced) | `view`, `climate`, `sun`, `gravity` |
| `water_journey` | A droplet journey reaches 5 moves | `start`, `how` |
| `water_challenge_complete` | Last water cycle challenge answered | `score`, `total` |
| `rock_explore` | Take a step or change the start (debounced) | `process`, `rock`, `steps` |
| `rock_challenge_complete` | Last rock cycle challenge answered | `score`, `total` |
| `layers_order_solved` | A cross-section's events are put in the right order | `section`, `tries` |
| `layers_all_solved` | All five cross-sections solved | `first_try` |
| `layers_bracket` | A bracketing question is answered | `section`, `right` |
| `layers_decay` | Change the decay model's isotope, time or percentage (debounced) | `isotope`, `half_lives` |
| `platemap_explore` | Change the map's region or layers (debounced) | `region`, `layers` |
| `platemap_challenge_complete` | Last plate map challenge answered | `score`, `total` |
| `worksheet_print` | Print button on a worksheet or answer key | `page` |
| `share_classroom` | A Share to Google Classroom link is clicked | `page` |
| `waitlist_signup` | The teacher plan waitlist form is sent successfully (never the email or anything typed) | `site`, `role`, `source` |
| `waitlist_prompt_click` | The "join the list" link in the note after a Share to Google Classroom click | `page` |

## Ads (Adsterra)

There are no ads yet. `AdSlot.astro` renders nothing at all while its keys in `src/lib/ads.mjs` are empty.
To switch ads on once Adsterra approves the site, copy the unit keys (32 hex characters) from the publisher
dashboard into `src/lib/ads.mjs`:

```js
native: '…',      // native banner
leaderboard: '…', // 728×90, needs `mobile` too
mobile: '…',      // 320×50
rectangle: '…',   // 300×250
```

Then:

- The slots on the home page and tool pages reserve space and load lazily, only on `earthsciencelab.org`.
- Ads wait for **Accept** in consent regions, and the banner wording mentions ads automatically.
- Teacher pages and answer keys never show ads (`ads={false}`).
- Students who arrive from Google Classroom, Canvas or Schoology, or through a Share to Google Classroom link
  (`?classroom=1`), get no ads on that device for 30 days (`AdFree.astro`, `adFreeUntil` in local storage).
- Update the Ads section of the privacy page (it switches its wording automatically, but check it reads right).

## The model, honestly

The finder uses the real method with a simplified Earth: P waves at 6.0 km/s and S waves at 3.5 km/s
through a uniform crust, straight paths along a flat surface, and the focus treated as if it were at the
surface. That gives S–P lag = d × (1/3.5 − 1/6.0), exactly 1 s per 8.4 km. Real seismologists use
travel-time tables, many stations, and solve for depth and origin time too. The optional magnitude,
ML = log10(A) + 3·log10(8·Δt) − 2.92 (a fit to the Richter nomogram, after Lillie), is labeled as a classroom
approximation. The map, towns and seismograms are fictional and generated by the model.

The Rock Layers Lab's cross-sections are drawings, not real places. Each is written as a history (the events in the
order they happened) and drawn by replaying that history, so the picture, the evidence and the answer cannot disagree;
a history in which two events that follow each other leave no visible evidence is rejected when the module loads. The
decay model uses the standard rounded half-lives (carbon-14 5,730 years, potassium-40 1.25 billion, uranium-238
4.47 billion, uranium-235 704 million, rubidium-87 48.8 billion; USGS “Geologic Time”) and treats every decay as
parent → daughter in one step with no daughter at the start, which the page says. The useful ranges of each method
are rough textbook values, labeled “roughly”, and the lab measurements printed under the cross-sections are made up
to give round answers.

## Map data, sources and licenses

The Plate Boundaries Map uses three kinds of data. Only the first comes from a package.

| Data | Source | License | How it is used |
| --- | --- | --- | --- |
| Land outlines | [Natural Earth](https://www.naturalearthdata.com/) 1:50m land polygons, redistributed as TopoJSON by the [`world-atlas`](https://github.com/topojson/world-atlas) npm package (version 2.0.2) | Natural Earth data is in the public domain; the `world-atlas` package is ISC-licensed (Copyright 2013–2019 Michael Bostock) | `scripts/plate-map-land.mjs` simplifies it to about 5,200 points (0.22° tolerance, islands under 0.35 square degrees dropped) and writes `src/lib/plate-map-land.mjs`, which is committed. `world-atlas` is a development dependency only: the site builds and runs without it, and nothing from it is shipped except the simplified outlines inside the map's SVG (about 55 KB of HTML before compression) |
| Plate boundaries | Drawn by hand for this lab, in `src/lib/plate-map.mjs` | Original to this project | A simplified schematic of about 60 lines between 15 plates. **It is not a plate model and contains no data from one.** No plate-boundary dataset (such as Peter Bird's PB2002 model or Hugo Ahlenius's GeoJSON conversion of it) is available as an npm package, so the lines were placed from well-known geography and may be 100–200 km from the true position. The page and the map's caption say so |
| Earthquakes and volcanoes | Curated examples, in `src/lib/plate-map.mjs` | Facts; rounded values as listed by the USGS earthquake catalog and the Smithsonian Global Volcanism Program | About 60 large or well-known earthquakes (name, year, magnitude, epicenter to about 0.1°) and about 60 well-known volcanoes. They are labeled as examples, not a catalog |

What keeps the hand-drawn map honest (`tests/plate-map.test.mjs`):

- every boundary's type, and which plate sinks at each subduction zone, is listed in the test and compared with the data, so no line is typed without being checked;
- the lines are tested against the Natural Earth land: trenches must lie in water within reach of their coast, mid-ocean ridges at sea (the Mid-Atlantic Ridge on land only in Iceland), collision zones, rifts and continental faults on land, and the lines must pass close to fixed points such as San Francisco, Þingvellir, the Dead Sea and the Challenger Deep;
- every line must end at another line unless it is one of five listed open ends, and each plate's name must sit nearest to one of that plate's own boundaries;
- each earthquake and volcano is assigned to its nearest boundary line by great-circle distance (four are assigned by hand, listed in the code, where a nearer line would be the wrong one), and must lie within 300 km (earthquakes) or 450 km (volcanoes) of it; the five hotspot volcanoes are marked as such.

Known simplifications, also stated on the page: one Indo-Australian Plate; Japan and far eastern Siberia on the North American Plate (no Okhotsk Plate); no Anatolian, Sunda, Caroline, Rivera or other small plates; one line each through the Mediterranean, around Fiji and along northern New Guinea; mid-ocean ridges drawn without their transform offsets; one type per line. The map is an equirectangular (latitude–longitude) grid.
