# Contributing to noaibot

Thanks for helping! noaibot keeps AI crawlers off websites. Every fix to the list, the matcher or the docs helps site owners decide who reads their content.

## Ways to contribute

| You can… | How |
|---|---|
| Add a new AI bot | Please add it to [ai.robots.txt](https://github.com/ai-robots-txt/ai.robots.txt), the shared list noaibot uses; it arrives here with the weekly update |
| Fix a category | Edit `KNOWN` in [scripts/update.mjs](scripts/update.mjs) with a link to the operator's documentation |
| Add a side-effect note | Edit `NOTES` in [scripts/update.mjs](scripts/update.mjs) |
| Report a false match | [Open a bug report](https://github.com/ckgiri/noaibot/issues/new?template=bug-report.yml) with the full user agent: blocking a person or a search engine is always a bug |
| Add a framework or server recipe | README examples are welcome without an issue |

## Set up

You need Node.js 18 or later.

```bash
git clone https://github.com/ckgiri/noaibot.git
cd noaibot
npm install
npm test           # all tests, including real browser and search engine user agents
npm run typecheck  # TypeScript
npm run update     # download the latest list into data/
npm run generate   # rewrite files/ from data/
npm run build      # builds dist/
```

## Project layout

| Path | What's in it |
|---|---|
| [scripts/update.mjs](scripts/update.mjs) | Downloads the list and adds categories, robots.txt-only flags and notes |
| [scripts/generate.ts](scripts/generate.ts) | Writes the files in files/ |
| [data/](data) | The full list, and the compact copy bundled in the package |
| [files/](files) | Ready-made robots.txt, server rules, bots.json and table.md |
| [src/](src) | The list, the matcher, robots.txt, the blockers and the server rules |
| [test/noaibot.test.ts](test/noaibot.test.ts) | Tests |

## Rules that keep noaibot reliable

1. **Never block people or search engines.** The tests check real browser, search engine and link-preview user agents; add any you find matched by mistake.
2. **Whole tokens, exact case.** Bots send their exact names; loose matching causes false blocks.
3. **Sources for categories and notes.** Link the operator's documentation in your PR.
4. **Credit the list.** The bot list comes from ai.robots.txt under the MIT License; keep its notice in LICENSE.
5. **Zero runtime dependencies.**

## Pull requests

- Keep each PR focused on one thing; several small PRs beat one large one.
- Run `npm run generate` if you changed the data, so files/ stays in step.
- All checks must pass on Node 18, 20, 22 and 24.
- Don't bump the version or edit the changelog; that happens at release time.

## Code of conduct

Be kind and assume good intent. Everyone taking part agrees to the [Code of Conduct](CODE_OF_CONDUCT.md).
