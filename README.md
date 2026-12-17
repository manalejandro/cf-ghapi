<div align="center">

<img src="https://ghapi.manalejandro.com/card/title?user=manalejandro&accent=emerald" alt="cf-ghapi title banner" width="900" />

<img src="https://ghapi.manalejandro.com/badge/visits?label=repo%20views&id=cf-ghapi" alt="Repository views" />
<img src="https://ghapi.manalejandro.com/card/languages?user=manalejandro&limit=6&accent=amber" alt="Languages" height="252" />
<img src="https://ghapi.manalejandro.com/card/stats?user=manalejandro&accent=sky" alt="GitHub stats" height="232" />

**Animated SVG cards and a JSON API for your GitHub README, built on Cloudflare Workers and KV.**

</div>

---

## What is cf-ghapi?

`cf-ghapi` transforms live data into animated SVG cards that you can embed in any GitHub profile README with a single `<img>` tag. Every card is generated on the edge, cached through Cloudflare KV, and served from a custom domain — no build step, no client-side JavaScript, no external image host.

It ships with:

- **Animated title banner** with your avatar, name, tagline and live GitHub stats.
- **Visit counter** backed by **Cloudflare KV**, with per-repo / per-label counters.
- **GitHub statistics** — repositories, stars, forks, followers and more.
- **Repository animations** — top repositories ranked with animated popularity bars.
- **Language distribution** — an animated donut of the languages you actually write.
- **Machines fleet dashboard** — CPU temperature, RAM, disk and UPS status from the `machines.manalejandro.com` API.
- **Electricity price** — PVPC price hour by hour from `kwh.manalejandro.com`.
- **A full JSON API** for every card, with CORS enabled.
- **A landing page** that previews every card and gives you copy-paste Markdown.

The project is **100% configurable** through `wrangler.jsonc` vars, so you can fork it and make it yours without touching the source code.

## Live cards

| Card | Endpoint | Default size |
| --- | --- | --- |
| Title banner | `/card/title` | `900 × 220` |
| Visit badge | `/badge/visits` | auto |
| Visit counter | `/card/visits` | `420 × 168` |
| GitHub stats | `/card/stats` | `540 × 232` |
| Top repositories | `/card/repos` | `540 × 354` |
| Languages | `/card/languages` | `540 × 252` |
| Machines fleet | `/card/machines` | `900 × 434` |
| Electricity price | `/card/energy` | `900 × 416` |

All cards accept `theme` (`dark` / `light`) and `accent` (`emerald`, `sky`, `violet`, `amber`, `rose`, `github`).

## Quick start

Add this centered block to your `README.md`:

```html
<div align="center">

![Title](https://ghapi.manalejandro.com/card/title?title=Your%20Name&subtitle=Your%20tagline)

<img src="https://ghapi.manalejandro.com/card/stats" height="232" alt="GitHub stats" />
<img src="https://ghapi.manalejandro.com/card/languages" height="252" alt="Languages" />

<img src="https://ghapi.manalejandro.com/card/repos" height="354" alt="Top repositories" />
<img src="https://ghapi.manalejandro.com/badge/visits?label=profile%20views" alt="Profile views" />

</div>
```

### Individual snippets

```html
<!-- Animated title banner -->
<img src="https://ghapi.manalejandro.com/card/title?title=Manuel%20Alejandro&subtitle=Building%20things%20on%20the%20edge" alt="Title banner" />

<!-- KV visit counter (per repo) -->
<img src="https://ghapi.manalejandro.com/badge/visits?label=repo%20views&id=my-repo" alt="Repo views" />

<!-- GitHub statistics -->
<img src="https://ghapi.manalejandro.com/card/stats?user=manalejandro" alt="GitHub stats" />

<!-- Top repositories, 6 rows -->
<img src="https://ghapi.manalejandro.com/card/repos?user=manalejandro&limit=6" alt="Top repositories" />

<!-- Language donut -->
<img src="https://ghapi.manalejandro.com/card/languages?user=manalejandro&limit=6" alt="Languages" />

<!-- Machines fleet -->
<img src="https://ghapi.manalejandro.com/card/machines" alt="Machines fleet" />

<!-- Electricity price -->
<img src="https://ghapi.manalejandro.com/card/energy" alt="Electricity price" />
```

> Tip: open [`https://ghapi.manalejandro.com`](https://ghapi.manalejandro.com) to preview every card and copy the snippets with one click.

## Query parameters

| Parameter | Cards | Description |
| --- | --- | --- |
| `title` | title | Banner title. Defaults to your GitHub display name. |
| `subtitle` | title | Banner subtitle. Defaults to your GitHub bio. |
| `user` | title, stats, repos, languages | GitHub login. Defaults to `GITHUB_USERNAME`. |
| `avatar` | title | Override the avatar image URL. |
| `badge` | title | Small chip on the right. |
| `stats` | title | Set `stats=0` to skip the live stat pills. |
| `label` | visits | Counter label. Defaults to `profile views`. |
| `id` | visits | Counter key (use one per repository/label). Defaults to `profile`. |
| `inc` | visits | Set `inc=0` to read the counter without incrementing it. |
| `limit` | repos, languages | Number of items (1–10). |
| `theme` | all | `dark` (default) or `light`. |
| `accent` | all | `emerald`, `sky`, `violet`, `amber`, `rose`, `github`. |

## JSON API

Every card has a JSON twin. All responses are CORS-enabled.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api` | API index and configuration. |
| `GET` | `/api/github?user=` | Aggregated GitHub statistics. |
| `GET` | `/api/visits?id=` | Current visit counter (`inc=1` to increment). |
| `GET` | `/api/machines` | Normalized machines fleet status. |
| `GET` | `/api/energy` | Normalized electricity price. |
| `GET` | `/health` | Health probe. |

Example:

```bash
curl -s https://ghapi.manalejandro.com/api/github | jq '.data.totals'
```

## Configuration

Everything is driven by **`wrangler.jsonc` vars**. Change them and redeploy.

| Variable | Default | Description |
| --- | --- | --- |
| `GITHUB_USERNAME` | `manalejandro` | Default GitHub login for every card. |
| `GITHUB_TOKEN` | *(secret, optional)* | Set with `wrangler secret put GITHUB_TOKEN` to raise the GitHub API rate limit. |
| `SITE_NAME` | `ghapi` | Branding used on the landing page and inside cards. |
| `SITE_URL` | `https://ghapi.manalejandro.com` | Absolute base URL used in the generated snippets. |
| `SITE_TAGLINE` | `Live, animated SVG cards…` | Hero tagline. |
| `SITE_DESCRIPTION` | `ghapi renders…` | Meta description and footer copy. |
| `GITHUB_REPO` | `manalejandro/cf-ghapi` | Linked from the landing page and footer. |
| `MACHINES_API` | `https://machines.manalejandro.com/api/machines` | Machines metrics upstream. |
| `ENERGY_PRICE_API` | `https://kwh.manalejandro.com/api/precio-luz` | PVPC price upstream. |
| `CACHE_TTL_SECONDS` | `600` | KV read-through cache lifetime for upstream data. |
| `DEFAULT_THEME` | `dark` | Palette used when no query parameter is provided. |
| `DEFAULT_ACCENT` | `emerald` | Accent used when no query parameter is provided. |

### Visit counters and Cloudflare KV

The visit counter is stored in a KV namespace bound as `GHAPI_KV`. Increments are buffered in the Worker isolate and flushed at most once every 5 minutes (or once 25 views pile up), so a README badge does not burn through your KV write quota. Reads always return the persisted value plus the buffered delta.

Create the namespace (the scripts resolve it by title, so the ids never need to be committed):

```bash
npx wrangler kv namespace create GHAPI_KV
npx wrangler kv namespace create GHAPI_KV --preview
```

`wrangler.jsonc` keeps the `id` and `preview_id` empty. `npm run dev`, `npm run deploy` and `npm run cf-typegen` generate a gitignored `wrangler.deploy.jsonc` with the ids of the authenticated account; `npm run test` uses a throwaway id for the local test pool.

## Development

```bash
npm install
npm run dev        # http://localhost:8787
npm run build      # bundle the Worker without deploying (CI)
npm run test:run   # run the test suite once
npm run typecheck  # TypeScript, no emit
npm run format     # Prettier
npm run cf-typegen # regenerate Env types after changing wrangler.jsonc
```

## Deployment

1. Authenticate: `npx wrangler login`.
2. Create the KV namespace (see above). Leave the ids empty: `npm run deploy` resolves them at deploy time.
3. Set the custom domain in the `routes` array:
   ```jsonc
   "routes": [{ "pattern": "ghapi.manalejandro.com", "custom_domain": true }]
   ```
4. *(Optional)* Raise the GitHub rate limit:
   ```bash
   npx wrangler secret put GITHUB_TOKEN
   ```
5. Deploy:
   ```bash
   npm run deploy
   ```

### Continuous integration

`.github/workflows/ci.yml` runs typecheck, tests and a Wrangler dry-run build on every push and pull request. The bundled Worker is uploaded as the `worker-bundle` artifact.

Deploys are manual: authenticate with `npx wrangler login` and run `npm run deploy`. If you want continuous deployment later, add a separate workflow with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets; the CI workflow does not need them.

## Project structure

```
src/
  index.ts              Router: pages, SVG cards and JSON API
  config.ts             Runtime configuration (wrangler vars + defaults)
  cards/                One renderer per SVG card
    kit.ts              Card shell, stat pills, icons
    title.ts            Animated title banner
    visits.ts           Visit badge + counter card
    stats.ts            GitHub statistics card
    repos.ts            Top repositories card
    languages.ts        Language donut card
    machines.ts         Machines fleet dashboard
    energy.ts           Electricity price card
  lib/
    github.ts           GitHub REST client + aggregation
    machines.ts         machines.manalejandro.com client
    energy.ts           kwh.manalejandro.com client
    cache.ts            KV read-through cache with stale fallback
    visits.ts           KV visit counter with buffered writes
    svg.ts              SVG toolkit (themes, animations, shapes)
    http.ts             Response helpers (CORS, cache-control)
    format.ts           Number/date formatting
  pages/
    home.ts             Landing page with live previews
test/
  index.spec.ts         Vitest + Workers test pool
```

## Design notes

- **Animations** are pure SVG/CSS (plus SMIL for gauges and the donut), so they play inside GitHub's `camo` image proxy without JavaScript.
- **No runtime dependencies** — only the Workers runtime, KV and `fetch`.
- **Resilient by design**: upstream failures fall back to the last known good value in KV; if there is none, a graceful SVG error card is returned instead of a broken image.

## License

[MIT](./LICENSE) © manalejandro
