# ANKUARU

Ethiopian commodity marketplace frontend, built with TanStack Start, React 19, and
Tailwind CSS 4. The API lives in [`backend/`](../backend/README.md).

## Development

Requires Node.js 22+.

```sh
npm install
npm run dev       # http://localhost:8080
```

Point the frontend at the API with `VITE_API_URL` (default `http://localhost:4000`).
See [`backend/README.md`](../backend/README.md) to run the API and database.

## Source structure

```text
src/
  routes/                 File-based routes: wiring only (see below)
  app/                    App shell: HTML document, providers, 404 and error pages
  router.tsx  server.ts  start.ts  styles.css   Framework entry points
  features/<feature>/     admin, auth, dashboard, marketplace, showcase
    pages/                One component per page, rendered by its route
    components/           The feature's UI; large pieces get their own folder
    schemas/              zod schemas: search params, forms, payloads
    stores/               Zustand stores (see State management)
    api/  hooks/  lib/  data/  types/
  shared/
    meta/                 Every page's <title>, description and share text
    api/                  API client, query keys, query client defaults
    lib/                  Utilities: validation helpers, persisted stores, formatting
    components/ui/        shadcn/ui primitives (added here by `npx shadcn add`)
    components/layout/    Header, footer, navigation
    hooks/  data/         Cross-feature hooks and sample data
  test/                   Vitest suites
```

### Routes, pages, validation and page text

A route file only connects the pieces; it holds no markup or rules:

```tsx
export const Route = createFileRoute("/dashboard/post-listing")({
  validateSearch: validateIntentSearch, // from features/<feature>/schemas
  head: () => pageHead(dashboardMeta.postListing), // from shared/meta
  component: PostListingPage, // from features/<feature>/pages
});
```

- **Pages** live in `features/<feature>/pages/` and read their route with
  `getRouteApi("/path")`, never by importing the route file.
- **Validation** lives in `features/<feature>/schemas/` as zod schemas with their
  user-facing messages. Forms use them through `react-hook-form` and
  `zodResolver`, or `safeParse` in multi-step flows; routes use the typed
  `validate…Search` functions the schema files export. Search params recover
  from bad input with `.catch`, so a malformed link opens the page with
  defaults. Rules mirror the API's, so the form reports what the API would refuse.
- **Page text** for `<head>` lives in `shared/meta/pages/<area>.ts`. Pages behind
  sign-in set `private: true`, which adds `noindex`.

Features may import from `shared/` and from each
other's APIs and types.

`shared/api`, `shared/components/ui`, `shared/hooks` and `shared/lib` never import
from `features/`. Two parts of `shared/` do:

- `shared/components/layout`, the site shell, shows the session state and links
  into the marketplace.
- `shared/data/demo.ts` holds sample records for several features.

## Loading: code splitting and skeletons

| Area                                 | Code                                              | While it loads                                         |
| ------------------------------------ | ------------------------------------------------- | ------------------------------------------------------ |
| Header, navigation, hero             | In the main bundle                                | Nothing                                                |
| Every page                           | Split per route automatically (`vite.config.ts`)  | The route's `pendingComponent`                         |
| Offer page                           | Its own chunk; the loader fetches the listing     | `OfferPageSkeleton`, inside the site header and footer |
| Dashboard pages                      | One chunk each                                    | `DashboardContentSkeleton`, inside the dashboard shell |
| Listing grids, dashboard tables      | With their page                                   | Skeletons matching the cards or rows, first load only  |
| Dialogs and heavy, optional features | `lazy()`, loaded on intent (hover, focus) or open | Inside the feature                                     |
| Images below the fold                | `loading="lazy"` `decoding="async"`               | A sized box (`aspect-*`), so nothing shifts            |

- Pending components are not split, so they can show while a page's code downloads.
- Skeletons replace content only on the first load (`isPending`, or `isLoading` for
  queries that can be disabled). Background refetches keep the current data on
  screen and set `aria-busy`; a failed refetch keeps showing the data already loaded.
- Skeletons are `aria-hidden` inside one `LoadingRegion` that announces the load,
  and stop pulsing when the visitor prefers reduced motion.
- Loading state comes from TanStack Query; it is never kept in a Zustand store.

## State management

Each kind of state has one home:

| State                                       | Tool                          | Where                                  |
| ------------------------------------------- | ----------------------------- | -------------------------------------- |
| Data from the API                           | TanStack Query                | `useQuery` with keys from `query-keys` |
| Client state shared across pages or visits  | Zustand                       | `features/<feature>/stores/`           |
| Filters, sorting and anything worth linking | TanStack Router search params | `validateSearch` on the route          |
| State of one component (open menus, a step) | `useState`                    | The component                          |

**Server data.** Never copy API data into a Zustand store; read it with
`useQuery`, and after a change invalidate the matching prefix from
`shared/api/query-keys.ts` (for example `queryKeys.me.listings`). Data that
belongs to the signed-in trader goes under `queryKeys.me`; it is removed when the
trader signs out or another trader signs in. API clients throw `ApiRequestError`,
so failed 4xx requests are not retried.

**Client stores.** One store per concern, named `use<Name>Store`, with its actions
defined inside the store. Persisted stores use `persist` with `browserStorage()`,
`skipHydration: true` and a `hydrated` flag, and are registered with
`registerPersistedStore`. Components read them through a feature hook that calls
`useHydrated(store)`, so the first client render matches the server's and changes
in other tabs are followed. Select only the fields a component uses:
`useSavedListingsStore((state) => state.savedIds)`.

| Store                   | Holds                                          | Storage key              |
| ----------------------- | ---------------------------------------------- | ------------------------ |
| `useSessionStore`       | The signed-in trader and their API token       | `ankuaru-session`        |
| `useSavedListingsStore` | Bookmarked listing IDs                         | `ankuaru-saved-listings` |
| `useSavedSearchesStore` | Saved marketplace searches                     | `ankuaru-saved-searches` |
| `usePreferencesStore`   | Price visibility, color theme, recent searches | `ankuaru-preferences`    |

## Analytics

Google Analytics 4 is off unless `VITE_GA_MEASUREMENT_ID` is set, and collects
only with consent. Business events are typed in `src/shared/lib/analytics.ts`.
Setup, environments, the event list and GA settings: [`docs/analytics.md`](docs/analytics.md).

## Scripts

| Command           | Purpose                            |
| ----------------- | ---------------------------------- |
| `npm run dev`     | Start the dev server               |
| `npm run build`   | Production build into `.output/`   |
| `npm run preview` | Serve the production build locally |
| `npm test`        | Run the Vitest suite               |
| `npm run lint`    | Lint with ESLint                   |
| `npm run format`  | Format with Prettier               |

## Deployment

`npm run build` uses Nitro to package the server. By default it produces a Node
server, which you start with `node .output/server/index.mjs`. On Vercel, Netlify, or
Cloudflare, Nitro detects the platform automatically; elsewhere, set
`NITRO_PRESET` (for example `NITRO_PRESET=cloudflare-module`) to choose a target.
# Ankuaru-Frontend
