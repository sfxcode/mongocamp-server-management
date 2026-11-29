# MongoCamp Server Management

A designed admin console on top of `@sfxcode/nuxt-ui-mongocamp`: everything the module's playground can do, in a
sidebar shell with its own theme, English and German.

It is a normal consumer of the published package (`@sfxcode/nuxt-ui-mongocamp` from npm, listed in `modules`), with
its own dependencies. Like the module (2.1+), it needs MongoCamp server 2.2 and Nitro 3 (`nitro` in `dependencies`).

By default the console **embeds the MongoCamp server**: the API runs inside the app's Nitro at `/api/mongocamp-server`,
on a MongoDB (`localhost:27017`, database `mongocamp-server-management`). `MONGOCAMP_EXTERNAL=true` makes it a client
of the server at `MONGOCAMP_URL` instead.

## Run

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build
```

The app uses port 3000, the same as the playground: an external development MongoCamp server only allows that origin
(CORS), so run one of the two at a time.

In development the embedded server makes sure `MONGOCAMP_ADMIN_USER` / `MONGOCAMP_ADMIN_PASSWORD` of `.env` exist as
administrator (`server/plugins/mongocamp-admin.ts`), so a fresh database can be signed into. The login form expects
an email address as user id. Without them, the server creates `admin` with a random password and prints it at the
first start.

## Configuration

Copy `.env.example` to `.env`.

| Variable | Purpose |
|---|---|
| `MONGOCAMP_EXTERNAL` | `true` = use the server at `MONGOCAMP_URL` instead of the embedded one (build time) |
| `MONGOCAMP_URL` | The external MongoCamp server |
| `CONNECTION_HOST`, `CONNECTION_PORT`, `CONNECTION_DATABASE` | MongoDB of the embedded server (`localhost`, `27017`, `mongocamp-server-management`); or `NUXT_MONGOCAMP_SERVER_CONNECTION_URI` |
| `MONGOCAMP_ADMIN_USER`, `MONGOCAMP_ADMIN_PASSWORD` | Development administrator of the embedded server; `scripts/shots.mjs` signs in with it |
| `MONGOCAMP_USE_SERVER_PROXY` | `true` = API key mode: no login, requests go through `/api/_mongocamp` |
| `MONGOCAMP_API_KEY` | The key for API key mode; stays on the server |
| `MONGOCAMP_PROXY_SHARED_SECRET` | If set, callers of the proxy must send it as `x-mongocamp-proxy-secret` |

## Docker

The build is a self-contained Node server (the single-page app, the embedded MongoCamp server and the API key proxy),
so the image holds only `.output` and runs as the unprivileged `node` user on port 3000. By default it embeds the
MongoCamp server and needs a MongoDB:

```bash
docker build -t mongocamp-server-management .
docker run -p 3000:3000 \
  -e NUXT_MONGOCAMP_SERVER_CONNECTION_URI=mongodb://mongo:27017 \
  -e NUXT_CONSOLE_ADMIN_USER_ID=admin@example.com -e NUXT_CONSOLE_ADMIN_PASSWORD=... \
  mongocamp-server-management
```

For a MongoCamp server of its own, build with `MONGOCAMP_EXTERNAL=true`. In login mode the browser then calls that
server directly, so `NUXT_PUBLIC_MONGOCAMP_URL` has to be an address the browser can reach, and the server has to allow
the console's origin (CORS).

```bash
docker build --build-arg MONGOCAMP_EXTERNAL=true -t mongocamp-server-management:external .
docker run -p 3000:3000 -e NUXT_PUBLIC_MONGOCAMP_URL=https://mongocamp.example.com mongocamp-server-management:external
```

| Where | Variable | Purpose |
|---|---|---|
| build argument | `MONGOCAMP_EXTERNAL` | `true` builds a client of an external server instead of embedding one |
| build argument | `MONGOCAMP_USE_SERVER_PROXY` | `true` builds API key mode (no login, no route guards). Decided when building, because it switches the guards |
| build argument | `MONGOCAMP_URL` | External only: default server URL baked into the build (`http://localhost:8080`) |
| container | `NUXT_MONGOCAMP_SERVER_CONNECTION_URI` | Embedded only: the MongoDB connection string (or `CONNECTION_HOST`, `CONNECTION_PORT`, `CONNECTION_DATABASE`, `CONNECTION_USERNAME`, `CONNECTION_PASSWORD`) |
| container | `NUXT_CONSOLE_ADMIN_USER_ID`, `NUXT_CONSOLE_ADMIN_PASSWORD` | Embedded only: this user is created as administrator, or gets this password, at every start |
| container | `NUXT_PUBLIC_MONGOCAMP_URL` | External only: the MongoCamp server, set when the container starts |
| container | `NUXT_MONGOCAMP_API_KEY` | The key for API key mode; there is deliberately no build argument for it, so it never ends up in an image layer |
| container | `MONGOCAMP_PROXY_SHARED_SECRET` | If set, callers of the proxy must send it as `x-mongocamp-proxy-secret` |

```bash
docker build --build-arg MONGOCAMP_USE_SERVER_PROXY=true -t mongocamp-server-management:proxy .
docker run -p 3000:3000 \
  -e NUXT_MONGOCAMP_SERVER_CONNECTION_URI=mongodb://mongo:27017 \
  -e NUXT_MONGOCAMP_API_KEY=... -e MONGOCAMP_PROXY_SHARED_SECRET=... \
  mongocamp-server-management:proxy
```

### Published images

`.github/workflows/docker.yml` builds both variants (linux/amd64 and arm64, both with the embedded server) and pushes them to the GitHub container
registry: from `main` (`edge`) and from version tags (`v1.2.3` gives `1.2.3`, `1.2` and `latest`). The API key variant
repeats every tag with `-proxy`. A pull request only builds the image, it pushes nothing.

```bash
docker run -p 3000:3000 -e NUXT_MONGOCAMP_SERVER_CONNECTION_URI=mongodb://mongo:27017 ghcr.io/sfxcode/mongocamp-server-management:latest
docker run -p 3000:3000 -e NUXT_MONGOCAMP_SERVER_CONNECTION_URI=... -e NUXT_MONGOCAMP_API_KEY=... ghcr.io/sfxcode/mongocamp-server-management:latest-proxy
```

A package is private after its first push; make it public once under the repository's Packages settings.

`.env` is not copied into the image (`.dockerignore`). The container has a health check on `/`. The fonts are fetched
while building, so the build needs network access.

## Where things are

| Path | What |
|---|---|
| `app/assets/css/main.css` | Design tokens: the lake / ember / stone scales, fonts, surfaces, chart colours |
| `app/app.config.ts` | Maps the scales onto Nuxt UI's colours and restyles tables, cards, modals |
| `app/layouts/default.vue`, `collection.vue`, `auth.vue` | Sidebar shell, shell plus collection panel, signed-out screens |
| `app/components/AppPage.vue`, `CollectionPage.vue` | Page frames: breadcrumb, actions, tabs |
| `app/components/AppSidebar.vue`, `CollectionPanel.vue` | Sidebar (menu, search, `MongocampServerStatus`, user menu) and the collection list |
| `app/composables/useNavItems.ts`, `useBreadcrumbs.ts` | The module's navigation and breadcrumb data, with the Buckets crumb pointed at the console's buckets list |
| `public/data/` | The demo data set the test data panel loads |
| `app/components/TestDataPanel.vue`, `app/composables/useTestData.ts` | Demo data reset and drop |
| `i18n/locales/` | The console's own strings (`serverManagement.*`); the module brings its own |
| `scripts/shots.mjs` | Screenshots through the installed Chrome: `node scripts/shots.mjs <outDir> [--dark] [--width=390] <route>…` |

## What comes from the module

Since `@sfxcode/nuxt-ui-mongocamp` 1.5.3 the console no longer carries its own copies of these:

| Need | From the module |
|---|---|
| Sidebar menu, breadcrumb | `useMongocampNavigation()`, `useMongocampBreadcrumbs()` |
| Links to the pages | `useMongocampPaths()` (module option `paths`; this app keeps the default `/secured/...` routes) |
| Collection list shared by the panel | `useMongocampCollectionNames()` — the collections table keeps it current |
| Roles for what to show, API key mode | `useMongocampRoles()` (`canSeeAdmin`, `canSeeManagement`), `useMongocampProxyMode()` |
| Server status in the sidebar | `MongocampServerStatus` |
| "Your access" for users who are not administrators | `MongocampUserAccess` |
