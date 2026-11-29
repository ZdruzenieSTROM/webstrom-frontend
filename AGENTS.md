# AGENTS.md

Frontend of [strom.sk](https://strom.sk), the website of the STROM, Matik and Malynár math seminars
(problem sets, solution uploads, results, events, archive) plus the admin used by the organisers.
The Django backend lives in [webstrom-backend](https://github.com/ZdruzenieSTROM/webstrom-backend).

Stack: Next.js (Pages Router) + React + TypeScript, MUI, TanStack Query + axios, react-admin, vitest +
Testing Library, Bun for installs and typechecking (`packageManager` in `package.json`), Node ≥ 22 as the
runtime for Next, oxlint's JS plugins and vitest.

Longer docs in `docs/`: `DEPLOYMENT.md` (deploy pipeline), `trailing-slash.md` (why backend URLs keep a
trailing slash and page URLs don't), `screeny.md` (what each participant-facing page shows).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Commands

| Task                          | Command                                                   |
| ----------------------------- | --------------------------------------------------------- |
| Install                       | `bun install`                                             |
| Dev server (`localhost:3000`) | `bun run dev`                                             |
| Typecheck                     | `bun run typecheck` (`bun check`, TypeScript 7's checker) |
| Lint (oxlint)                 | `bun run lint` (fix: `bun run lint:fix`)                  |
| Format (oxfmt)                | `bun run format` (fix: `bun run format:fix`)              |
| Tests                         | `bun run test --run` (`bun run test` stays in watch mode) |
| Production build              | `bun run build`                                           |

`bun test` (without `run`) starts Bun's own test runner instead of vitest; always use `bun run test`.

CI (`branch-test` in `.github/workflows/test.yml`) runs `bun run typecheck`, `bun run lint`, `bun run format`,
`bun run test`, `bun run build` on every PR; run the same five before pushing. `bun run build` rewrites `next-env.d.ts` to
`.next/types/...` paths; don't commit that change (`git checkout next-env.d.ts`).

### Which backend the dev server talks to

- The committed `.env` sets `BE_PROTOCOL` / `BE_HOSTNAME` / `BE_PORT`; later uncommented lines win, and by
  default that is the deployed test backend, `https://test.strom.sk`. No local backend is needed for FE work.
- Shortcuts that override `.env`: `bun run dev:local` (`localhost:8000`), `bun run dev:test`,
  `bun run dev:prod`.
- Don't commit `.env` changes. For other values use the shortcuts or a gitignored `.env.local`, which Next
  loads with higher priority than `.env`.
- `DEBUG_SERVER=true` logs every server-side API call.
- The browser calls relative `/api`, `/media`, `/django-admin` and `/static`. Locally `src/proxy.ts`
  rewrites them to the backend; on deployed servers nginx does it. The Next server calls the backend URL
  directly. Backend URLs keep their trailing slash; page URLs have it stripped by a 308 redirect.

### Checking a change against real data

Code that parses, formats, labels or wraps backend data should be run over what production really holds,
not only over hand-picked examples: real values carry the cases nobody thinks of (abbreviations like
`M. R. Štefánika` in school names, `4. ročník` in grade names, competitions that store a calendar year).

- Most read-only lists are public: `curl https://strom.sk/api/<path>/` with no login, e.g.
  `personal/schools`, `competition/grade`, `competition/competition`, `competition/semester`,
  `competition/event`. Take the path from the `apiOptions` entry that feeds the field in `src/api/api.ts`.
- Read only: GET with `curl`; with `bun run dev:prod`, don't log in, save or upload. Results and comments
  name real participants: use them to check behaviour, but keep their names out of fixtures, screenshots and
  PR text.

## Architecture

### API layer — `src/api`

- Every backend call is an entry in `createApiOptions` in `src/api/api.ts`, nested by URL path
  (`apiOptions.competition.semester.byId(id)` → `/competition/semester/{id}`).
- A query returns `{queryKey, queryFn, enabled?}`; the key mirrors the path segments plus params. Guard
  optional ids with `enabled: id != null` (the backend sometimes sends `null` where types say `undefined`).
- A mutation is wrapped in `mutationOptions({mutationFn})`. Ids usually travel in the mutation variables; an
  upload target for `FileUploader` takes its id as a factory argument, because the component sends only the
  `FormData` (`uploadOptions={apiOptions.competition.solution.uploadSolutionFile(id)}`).
- Components consume them directly: `useQuery(apiOptions.x.y(...))`, `useMutation(apiOptions.x.y())`, or
  spread to add callbacks: `useMutation({...apiOptions.x.y(), onSuccess})`. A fetch triggered by a click goes
  through `queryClient.fetchQuery(apiOptions.x.y(...))`. Don't call axios from components; the one exception is
  react-admin's `Admin/dataProvider.ts`, which uses `apiAxios` directly by design.
- `apiOptions` uses the browser axios instance; `createSSRApiOptions(req)` builds the same tree on an
  instance that forwards the request's auth cookie and CSRF header. Auth is the Django `sessionid` cookie
  plus `X-CSRFToken`, set up in `src/api/apiAxios.ts`.

### Pages: SSR prefetch + hydration

- Routes live under `src/pages/{strom,matik,malynar}/…`. The `strom` file is the implementation; the
  `matik` and `malynar` files re-export its page and `getServerSideProps`. The seminar comes from the
  URL via `useSeminarInfo` / `getSeminarInfoFromPathname`.
- A page's `getServerSideProps` creates a `QueryClient`, awaits `commonQueries(...)` (menu, footer, logo)
  plus `prefetchQuery(createSSRApiOptions(req)....)` for its own data, and returns
  `props: {dehydratedState: dehydrate(queryClient)}`. `_app.tsx` wraps pages in a `HydrationBoundary`, so
  components using the same `apiOptions` entry render with data on first paint.
- Use the same `apiOptions` entry on server and client — the query keys must match for hydration.
- Format dates with the helpers in `src/utils` (`formatDate.ts`) so server and browser render the same.

### Admin

- `/admin` is react-admin (`src/components/Admin`), rendered client-side only (`dynamic(..., {ssr: false})`).
  Resources are in `Admin/resources`, the data provider in `dataProvider.ts`, Slovak UI strings in
  `Admin/translations/sk_SK.ts`.
- `/{seminar}/admin/*` (grading, problem correction) are ordinary Next pages with the SSR pattern above.

### Where code goes

- Shared hooks and helpers: `src/utils`. Shared API types: `src/types/api`. Theme: `src/theme`.
- Put a helper any part of the app could use in `src/utils`, not next to its first consumer.
- Imports use the `@/` alias for `src/`; import order is enforced by `simple-import-sort`.

## Tests

- vitest + jsdom + Testing Library; test files sit next to the code as `*.test.ts(x)`.
- `vitest.setup.ts` mocks globally: `next/router` (use `mockRouter` from `next-router-mock`),
  `next/font`, `useHasPermissions` (permitted by default), and `@/api/apiAxios` (`get` / `post` / `patch`
  are `vi.fn()`; stub per test with `vi.mocked(apiAxios.get).mockImplementation(...)`).
- Render with `renderWithProviders` from `src/utils/testUtils.tsx` (QueryClient with no retries, alert
  provider, MUI theme); fixtures such as `makeSolution` live there too.

## Deploys

- Merging to `master` deploys nothing. Test (test.strom.sk) and prod (strom.sk) are deployed manually by
  maintainers through the `deploy-test.yml` / `deploy-prod.yml` workflows; see `docs/DEPLOYMENT.md`.
- Check a merged change on test before it goes to prod.

## Conventions

- **Slovak copy written in the frontend uses tykanie** — 2nd person singular, informal: "Skontroluj",
  never "Skontrolujte". This includes `Admin/translations/sk_SK.ts`. Messages that come from the backend
  are shown as they are.
- Before a decision that shapes more than one change — a new dependency, a pattern, an architecture or
  testing approach — check the current official docs and how the community solves it (maintainers'
  guidance, well-used projects, issue threads). Name what you found and the alternative you rejected in the
  PR. Routine edits within an existing pattern don't need this.
- Commits and PR titles: short imperative English sentence ("Prefetch archive events during SSR"); prefix
  with the issue number when there is one (`852: Fix tiny checkboxes in RA on Firefox`).
- A PR that fixes an issue links it with `Closes #N`.
- Show in the PR how the change was tested: before/after screenshots for UI changes, and what you ran or
  clicked through (commands, URLs, which backend) for the rest.
- `master` needs a green `branch-test` and one approving review.

## Screenshots in PRs

- Attach images and videos through GitHub's own upload: drag-and-drop in the web editor, or
  `gh pr create|edit|comment --attach <file>` (gh ≥ 2.99, write access to the repo; from a fork only the web
  editor works) from a terminal or an agent. With `--body-file`, a local path in the body
  (`![after: menu open](./after.png)`) is replaced by the uploaded URL and keeps its alt text; attached files
  the body doesn't reference are appended.
- Don't commit screenshots, neither into the PR nor to a side branch: every clone fetches them, and the
  images break when the branch is deleted.
- Uploads are public, because the repo is, and you can't delete them yourself. Use test data: no real
  participants' names, nor anything only admins see about real people (emails, addresses, phone numbers,
  unpublished points). Crop or blur it out, and look at the file before uploading.
