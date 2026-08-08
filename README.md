# Grind Generator

A local webapp for building [BattlePass](https://battlepass.advancedplugins.net/) quest files for
a Minecraft server. It produces the YAML files a grind needs:

| File | Tier | Quest ids |
| --- | --- | --- |
| `daily-quests.yml` | daily | `1`, `2`, … |
| `week-1-quests.yml` … `week-3-quests.yml` | weekly | `1_1`, `2_7`, … |

**Marathon quests** run the length of the grind. The plugin only reads daily and weekly
files, so they ride along at the top of `week-1-quests.yml` with their own ids (`mar_1`),
their own colours, and `MARATHON QUEST:` in the icon name. They are still a separate tier
everywhere in the app — pick "Marathon" wherever you pick a file.

Every file is written as a `quests:` root with its entries indented two spaces, and
`actions-version` as the last line at column 0.

Everything is stored in your browser's localStorage. Nothing is uploaded anywhere.

## Running it

```sh
npm install
npm run dev      # http://localhost:5173
```

Other scripts:

```sh
npm test         # YAML round-trip + lore generation tests
npm run build    # static build into dist/ (Pages-ready: relative base + HashRouter)
npm run preview  # serve the built output
npm run gen:data -- 1.21.8   # regenerate the material/mob registries for another MC version
```

## What each page does

- **Overview** — each file as a card: quest counts, points, action breakdown, and lint
  results. Click through to a file to reorder, disable, duplicate, move, or renumber quests.
- **Quest editor** — searchable action picker (36 internal + ~100 plugin actions from the wiki),
  a variable input that changes shape per action (material/mob/enchantment picker, free text, or
  a `root:` sub-map), worlds, regions, complete-commands, multi-step builder, and a live preview
  that renders `&a` and `{#RRGGBB}` colour codes exactly as they appear in game.
- **Library** — a reusable pool of quests. Import last season's `.yml` files here and every quest
  in them becomes something you can drop into a new grind, re-numbered and re-templated for its
  new tier.
- **Bulk generate** — one quest per material from a single template. Quick groups cover the
  repetitive families: all corals, all dyes, all terracotta, all wool, all buttons, all logs.
- **Templates** — per-tier naming and colour patterns, world lore labels, and the shop hint line.
  Changing one regenerates every templated quest.
- **Export & import** — per-file YAML preview with copy/download, all of them as a zip, and a
  workspace JSON export for backup.

Leaving a quest's `variable:` empty is meaningful: it counts *any* block, mob, or item, and
the generated lore says so ("break 15000x blocks").

The material picker keeps your search text after each pick, offers matching groups inline
(type "button" → **All buttons 14**), and has an "add all N matches" button.

## How the YAML is generated

`src/lib/yaml/serialize.ts` dumps each quest separately with `js-yaml` and assembles the document
itself, because the plugin's files use things YAML dumpers throw away:

- `# ── Section ──` dividers, kept on `quest.section`
- quests commented out in place, kept on `quest.enabled`
- `actions-version` as the final line

Dump options mirror SnakeYAML (what BattlePass writes): list items flush with their key, single
quotes, `''` for empty strings. Long `variable:` OR-lists stay on one line rather than folding at
80 columns — valid either way, and easier to diff.

Quest keys are always quoted. SnakeYAML reads YAML 1.1, where a bare `1_1` is the number 11.

`src/lib/yaml/parse.ts` reads all three shapes you might paste in: a flat top-level map, one
uniformly indented, or one wrapped in a `quests:` root.

## Tests

`npm test` covers the two things most likely to break:

- **Round trip** — `fixtures/*.sample.yml` (real files from past grinds) parse, re-serialize to
  the same values, and are stable on a second pass. Comments, disabled quests, section dividers,
  `OR` lists, sub-map variables, and multi-step quests all survive.
- **Lore generation** — generated quests match the hand-written lore in those fixtures line for
  line, including the marathon quests, the world-restriction warning, the `/sellgui` hint, and
  where long lists wrap.

## Data

`src/data/materials.json`, `entities.json`, and `enchantments.json` are generated from
[minecraft-data](https://github.com/PrismarineJS/minecraft-data) (currently **1.21.11**) and
committed, so the app works offline. Item icons come from a public CDN and fall back to a letter
tile when unreachable.

`src/data/actions.ts` is the action catalog, transcribed from
[the actions wiki](https://wiki.advancedplugins.net/actions/actions). Each entry records what
`variable` expects, which is what drives the editor's inputs and the material/mob typo warnings.

## Deploying to GitHub Pages

`.github/workflows/deploy-pages.yml` builds and publishes on every push to `main`. It runs the
tests first, so a broken round trip fails the deploy rather than shipping.

One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**. After that
the app lives at `https://<user>.github.io/grind-generator/`. The build is Pages-safe already —
`base: './'` for the subpath and `HashRouter` so deep links don't 404.

Because everything is stored in localStorage, the hosted copy and your localhost copy keep
separate workspaces. Move a grind between them with **Export workspace JSON** / **Restore
workspace JSON** on the Export page.
