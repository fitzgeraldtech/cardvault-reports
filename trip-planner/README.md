# Christmas Road Trip 2026 — interactive planner

A shared, dog-aware, Tesla-aware planner for the 16-day Dallas ⇄ Southern California trip (Dec 19, 2026 – Jan 3, 2027).
One dataset drives every view: map, itinerary, stays, activities, charging, logistics, budget, AI assistant and history.

- **Live, private copy on claude.ai:** https://claude.ai/artifact/KnCFjFnrfkPbZCqVGEjwts. It uses a shared database, a Claude assistant and per-user names. Share it from the page's Share menu.
- **Self-hosted copy:** run `server/server.mjs` (zero dependencies) to get token-based sharing, live sync, offline mode, an AI provider of your choice and a REST API for external AIs.

## Run it

```bash
cd trip-planner
node tools/build.mjs              # builds dist/ (index.html, artifact.html, data, service worker)
node server/server.mjs            # http://localhost:8787  (open mode: anyone who can reach it is owner)
```

Requires Node 18+. Nothing to install unless you want the Anthropic AI provider (`npm i @anthropic-ai/sdk`).

### Configure sharing, AI and data refresh (environment variables)

| Variable | Purpose |
|---|---|
| `TRIP_TOKENS="owner:Alex:longsecret1,editor:Sam:longsecret2,viewer:Grandma:longsecret3"` | Per-person access links: `http://host:8787/?key=longsecret2`. Roles: owner (everything, import/reset), editor (edit, approve proposals), viewer (read, comment). Without it the server runs in **open mode**; don't expose that publicly. |
| `AI_PROVIDER=anthropic` + `ANTHROPIC_API_KEY` (+ optional `AI_MODEL`, default `claude-opus-5-5`) | Assistant through the official Anthropic SDK, run on the server; the key never reaches the browser. |
| `AI_PROVIDER=openai-compatible` + `OPENAI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` | Any OpenAI-compatible endpoint (OpenAI, Azure, local Ollama/LM Studio, …). |
| `NREL_API_KEY` | Enables “Fetch from AFDC” on the Charging page (DOE stations within the route corridor). Free key at developer.nrel.gov. |
| `PORT`, `DATA_DIR` (default `./trip-data`), `STATIC_DIR` | Server basics. Data is plain JSON files, so back up `DATA_DIR`. |

Deploy anywhere that runs Node (a small VM, Fly.io, Render, a home server behind Tailscale). Put it behind HTTPS so the service worker (offline mode) and secure tokens work.

### Rebuild the geography

`node tools/build-geo.mjs <dir with Natural Earth 10m GeoJSON> public/data` regenerates the basemap and road graph from Natural Earth (public domain): `ne_10m_roads`, `ne_10m_admin_1_states_provinces_lakes`, `ne_10m_parks_and_protected_lands_area`, `ne_10m_populated_places_simple`. `node tools/seed.mjs public/data/seed.json` regenerates the starting itinerary.

## How it's built

```
src/js/routing.js   Dijkstra routing on the Natural Earth highway graph (road-following geometry + road miles)
src/js/core.js      Data model, validated change operations, undo inverses, risk levels, 3-dog eligibility,
                    day planner (legs, schedule, time zones, sunrise/sunset, dog score, alerts),
                    charging-gap analysis, trip stats, AI contract + impact diff   (shared with the server)
src/js/store.js     Store + adapters: claude.ai Artifact DB · Node server (REST + SSE) · this-browser-only
src/js/map.js       Leaflet map with offline vector basemap and layer toggles
src/js/views.js     All screens       src/js/app.js   shell, routing, events, AI provider, export/import
server/server.mjs   Static host, REST API, live sync, auth, AI proxy, AFDC fetch, external change-set intake
tools/              build.mjs · build-geo.mjs · seed.mjs        public/data/  seed + geography
```

**Every edit is a validated change set.** Each operation is `put`, `set` or `del` on one entity. The store validates it against the trip's rules (references exist, coordinates in range, the dog requirement), stores the inverse for undo, records who made it (person, AI or import), and syncs it. Concurrent edits use per-entity revision checks: if someone changed the same item first, your edit is refused with a message instead of silently overwriting theirs.

## Making changes

- **Manually:** edit in the UI. Undo or restore from *History & data*.
- **With the built-in assistant** (claude.ai copy, or the server with an AI provider): describe the change. The assistant returns a proposal showing the operations, their risk, the effect on each day's miles, hotel, overnight charging and dog score, and its sources. You apply all or part of it. With autonomy set to “Auto-apply low-risk additions”, only additions like optional activities or chargers apply without a click. Overnight, hotel and route changes always need approval. Nothing is ever booked or purchased.
- **With any other AI:** *Assistant → Use another AI → Copy context pack*, paste it into ChatGPT, Gemini, Claude or another assistant, then paste its JSON reply back under *Import change set*. Server users can also `POST /api/changesets` with an editor token. These are always queued for human review.

Change-set format:

```json
{ "title": "Stretch Day 3 to Yuma", "reason": "Cuts ~115 mi from Day 4",
  "sources": [{"label": "…", "url": "https://…", "kind": "official"}],
  "ops": [ {"t": "set", "c": "days", "id": "d3", "p": "endPlaceId", "v": "yuma"} ] }
```

REST (server): `GET /api/state`, `GET /api/export`, `GET /api/context` (instructions + trip JSON for an AI), `POST /api/changes`, `POST /api/changesets`, `GET /api/events` (SSE). Send `Authorization: Bearer <token>`.

## What is and isn't verified

The research for this build ran on 2026-11-28 through web search. Every fact carries a state:
- **Checked:** seen on an official page.
- **Reported:** third-party or general knowledge.
- **Conflict:** sources disagree.
- **Unverified:** no source found.

Coordinates marked *approx.* are town or area positions, not street addresses. Distances and times come from a generalized road network with assumed average speeds (planning grade, typically within 5–10% of navigation). Short park access roads not in the dataset are drawn dashed. Climate figures are rounded normals, not forecasts. No prices, availability or bookings were invented. Rates are blank until you enter them.
