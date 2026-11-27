# Learn with Tests

Learn programming languages by writing tests, in the spirit of
[Learn Go with Tests](https://quii.gitbook.io/learn-go-with-tests): small problems
solved test-first, one language feature at a time, then real applications.

Every exercise runs in the browser **and** on your machine. The first track is Python.

## Quick start

You need Node 22+ and [uv](https://docs.astral.sh/uv/).

```sh
npm install
uv sync
npm run dev          # the site, at http://localhost:4321
npm run check        # everything CI runs
```

## How it fits together

```
content/tracks/<track>/track.yaml        a track: its parts and chapter order (the curriculum)
content/tracks/<track>/chapters/*.mdx    the chapters that are written
examples/<language>/<chapter>/vN/        each chapter's code, one folder per step
packages/design/                         the design system: tokens.json, components.css
packages/runner-core/                    the Runner contract every language implements
packages/runner-python/                  Pyodide + pytest in a Web Worker
apps/site/                               the Astro site: layouts, pages, components
tooling/validate_examples.py             tests, type-checks and lints every step
```

**The code is the source of truth.** Chapters never paste their code. They point at
files in `examples/`, which CI runs through pytest, `mypy --strict` and ruff on every
push. If a snippet is on the page, it passed. (One-line illustrations and quoted error
output can live in the prose.)

**Every step is a complete project.** `examples/python/hello_world/v4/` holds the code
exactly as it stands at that point in the chapter, with its tests. Readers can `cd`
into any step and run it; the validator checks each step on its own, the same way.

**Navigation is generated.** `track.yaml` is the only place a chapter's position is
written down. The track page's curriculum, the chapter sidebar, previous/next links and
progress all come from it, so they can't disagree. A chapter listed there with no file
yet shows as "Coming soon"; a file that isn't listed fails the build.

**One design source.** `packages/design/tokens.json` is the same tokens file as the
Learn with Tests design system. `npm run build -w @lpwt/design` compiles it to CSS
variables (light by default, dark from the reader's system setting), and
`components.css` holds the design system's component classes (`lwt-…`). Change a
colour in `tokens.json` and the whole site follows.

## Pages

| URL | What |
| --- | --- |
| `/` | Home: a live taster exercise, the two ways to learn, tracks, the TDD cycle |
| `/<track>/` | Track page: continue card, the curriculum by part, setup and run modes |
| `/<track>/<chapter>/` | Chapter: track sidebar, step strip, prose and exercises, contents |
| `/tdd/` | A short guide to the red, green, refactor cycle |
| `/progress/` | Progress across tracks, kept in this browser, with a reset |

Search is [Pagefind](https://pagefind.app), built after `astro build`. It indexes
chapter text only (not exercises) and searches the current track by default. In
`npm run dev` the search box explains that it works on the built site; use
`npm run build && npm run preview`.

## Writing a chapter

1. Add the chapter to `content/tracks/<track>/track.yaml` if it isn't listed.
2. Add the steps under `examples/<language>/<chapter>/v1`, `v2`... Each needs its tests.
   Run `npm run validate:python` until it's green.
3. Write `content/tracks/<track>/chapters/<slug>.mdx`. Its frontmatter names the
   example folder and lists the steps, one per version folder, each with a title and
   a kind (`make-it-pass` or `refactor`). That list drives the step strip and progress.
   Set `status: draft` to keep it out of production builds.
4. Show code with `ExampleCode`. Marker props highlight what changed (in yellow: green
   means a passing test on this site):

   ```mdx
   <ExampleCode file="hello_world/v4/hello.py" ins={[7, 8]} />
   <ExampleCode file="app/v3/server.py" region="routes" />  {/* # region routes ... # endregion */}
   <ExampleCode file="numbers/v4/test_bill.py" lines="24-29" />    {/* just the new tests */}
   ```

   Any file type works (`pyproject.toml` is highlighted as TOML). A chapter with no
   in-browser exercises, like Setup, leaves out `steps`: it gets no step strip, and the
   track page lists it as "Reading".

5. Add one `Exercise` per step. Tests and solution come from `dir`; the reader starts
   from `starter` (usually the previous step's file) or literal `starterCode`:

   ```mdx
   <Exercise title="Say hello in Spanish" dir="hello_world/v5" starter="hello_world/v4/hello.py" />
   <Exercise title="Name the prefix" dir="hello_world/v3" starter="hello_world/v2/hello.py" kind="refactor" />
   ```

6. Asides use `<Callout title="...">` or `<Callout kind="caution" title="...">`.

## The browser runner

`@lpwt/runner-python` loads [Pyodide](https://pyodide.org) 314.0.7 (CPython 3.14.2,
pytest 9.0.2) in a Web Worker on the first **Run tests** click. One worker serves the
whole page; runs are queued, each gets a fresh directory and module cache, and a run
that takes over 10 seconds gets the worker restarted. The same `harness.py` runs in CI
under Node (`npm run test:runners`), so the browser path is tested without a browser.

Pyodide and pytest load from the jsDelivr CDN. To self-host, set
`PUBLIC_PYODIDE_INDEX_URL` at build time and serve the **full Pyodide release**
(from the [GitHub release](https://github.com/pyodide/pyodide/releases) archive) at that
path. Don't substitute wheels from PyPI: Pyodide builds its own, and the browser rejects
files whose hashes don't match `pyodide-lock.json`.

When you upgrade Pyodide, change `PYODIDE_VERSION` and the `pyodide` devDependency
together (a test checks they match), and move `.python-version` and `requires-python`
to the CPython it bundles.

## Adding a language

1. Implement `Runner` from `@lpwt/runner-core` in `packages/runner-<language>/`.
   In-browser where practical (JavaScript in a sandboxed worker, Go via an interpreter
   compiled to WebAssembly); behind a remote sandbox where it isn't (Rust).
2. Add `examples/<language>/` and a validator for it, plus a CI job.
3. Add an exercise element for the language (or generalise `python-exercise` to take a
   runner).
4. Add `content/tracks/<language>/track.yaml`. Until it has `status: ready` it shows
   on the home page and in the track switcher as planned. Add a tile colour pair
   (`track-<id>-bg`, `track-<id>-ink`) to the design tokens.

The site, the content conventions and the authoring components stay the same.

## Progress

Readers' code, "passed" markers and the last chapter per track are kept in
`localStorage` under `lpwt:v1:`. There are no accounts and no server. The step strip,
the track page's continue card and chapter statuses, and `/progress/` all read the
same keys; exercises announce a pass with a `lwt:progress` event so they update live.

## Versions

Dependencies are pinned to exact versions that had been public for at least two
weeks when chosen. Python tooling is pinned in `pyproject.toml` and `uv.lock`.
