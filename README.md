<div align="center">

<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ckgiri/noaibot/main/docs/noaibot-logo-dark.png">
    <img src="https://raw.githubusercontent.com/ckgiri/noaibot/main/docs/noaibot-logo.png" alt="noaibot" width="300">
  </picture>
</h1>

<h3>Keep AI crawlers off your site, in one line.</h3>

<p>
  <a href="https://www.npmjs.com/package/noaibot"><img src="https://img.shields.io/npm/v/noaibot?color=blue" alt="npm version"></a>
  <a href="https://github.com/ckgiri/noaibot/actions/workflows/ci.yml"><img src="https://github.com/ckgiri/noaibot/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://www.npmjs.com/package/noaibot?activeTab=dependencies"><img src="https://img.shields.io/badge/dependencies-0-brightgreen" alt="zero dependencies"></a>
  <a href="https://www.npmjs.com/package/noaibot"><img src="https://img.shields.io/npm/types/noaibot" alt="TypeScript types included"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/noaibot" alt="MIT license"></a>
</p>

<p>
  <a href="#installation">Installation</a> ·
  <a href="#check-a-site">Check a site</a> ·
  <a href="#robotstxt">robots.txt</a> ·
  <a href="#nextjs">Next.js</a> ·
  <a href="#block-at-the-server">Block at the server</a> ·
  <a href="#legal-opt-out-tdmrep">Legal opt-out</a> ·
  <a href="#nginx-apache-caddy-haproxy">nginx, Apache, Caddy</a> ·
  <a href="#choose-what-to-block">Choose what to block</a> ·
  <a href="#watch-out">Watch out</a> ·
  <a href="#the-list">The list</a> ·
  <a href="#api">API</a> ·
  <a href="#credits">Credits</a>
</p>

</div>

**noaibot** keeps AI crawlers, the bots that collect web pages to train AI models or answer questions with your content, away from your site. It comes with a list of 200+ AI bots (GPTBot, ClaudeBot, PerplexityBot, CCBot, Bytespider, Meta's crawlers and many more), sorted into **training**, **search** and **assistant** bots, and gives you everything to act on it:

- a **robots.txt** that asks them to stay away,
- a **one-line blocker** for Express, Next.js, Cloudflare Workers, Hono, Deno and Bun that turns away the ones that don't ask,
- ready-made **nginx, Apache, Caddy and HAProxy** rules.

```js
// Next.js: middleware.ts
import { block } from "noaibot";
import { NextResponse } from "next/server";

export function middleware(request) {
  return block(request) ?? NextResponse.next();
}
```

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ckgiri/noaibot/main/docs/noaibot-preview-dark.png">
    <img src="https://raw.githubusercontent.com/ckgiri/noaibot/main/docs/noaibot-preview.png" alt="The one-line noaibot middleware and the robots.txt it serves, next to a request log: GPTBot, ClaudeBot, CCBot, Bytespider and PerplexityBot get 403, while Chrome, Googlebot and Safari on iPhone get 200." width="100%">
  </picture>
</p>

## ✨ Features

- 🤖 **209 AI bots**, from the community-maintained [ai.robots.txt](https://github.com/ai-robots-txt/ai.robots.txt) list, refreshed every week
- 🏷️ **Categories**: block bots that train AI models, but keep AI search engines that send you visitors, or any mix you like
- 📄 **robots.txt** generator, with your own rules appended
- 🚧 **Real blocking**: robots.txt is only a request, and some bots ignore it; the middleware and server rules answer them with 403
- 🎯 **No false alarms**: whole-token, exact-case matching, tested against real browsers, Googlebot, Bing, DuckDuckGo, Yandex, Baidu, Sogou and the link previews of Slack, X, LinkedIn, Discord, WhatsApp and Telegram
- ⚖️ **Legal opt-out**: the W3C TDM Reservation Protocol (header, meta tag and `/.well-known/tdmrep.json`), the machine-readable opt-out EU copyright law recognises, plus `noai` and `noimageai`
- ▲ **Next.js helpers**: `robots()` for `app/robots.ts` and `nextHeaders()` for `next.config.js`
- 🔍 **Check any site**: `npx noaibot check example.com` shows which AI bots its robots.txt lets in, and which opt-out signals it sends
- ⚠️ **Side effects explained**: bots whose blocking also breaks something else, like Facebook and WhatsApp link previews, carry a note
- 📦 **Zero dependencies**: under 10 KB minified and gzipped. Node.js 18+, edge runtimes, browsers, Deno and Bun, ESM and CommonJS, with TypeScript types

## Installation

```bash
npm install noaibot
```

No code at all? Copy a ready-made file from [files/](files): `robots.txt`, `nginx.conf`, `.htaccess`, `Caddyfile`, `haproxy.txt` or `tdmrep.json`.

## Check a site

```bash
npx noaibot check nytimes.com
```

```
AI bot check for https://nytimes.com

robots.txt: found
Blocked 41 of 209 AI bots:
  training    16 blocked,  37 allowed
  search      11 blocked,  37 allowed
  assistant    9 blocked,  27 allowed
  other        5 blocked,  67 allowed

Well-known bots:
  blocked  GPTBot               Disallow: / (its own group)
  blocked  ClaudeBot            Disallow: / (its own group)
  blocked  CCBot                Disallow: / (its own group)
  …

AI opt-out signals:
  no  /.well-known/tdmrep.json
  no  tdm-reservation header
  no  X-Robots-Tag: noai
```

It reads robots.txt the way RFC 9309 describes (a bot's own group before `*`, the longest matching rule wins), and is also available in code as `checkSite(url)`. The command line can also print ready-made files: `npx noaibot robots`, `npx noaibot nginx` (or `apache`, `caddy`, `haproxy`) and `npx noaibot tdmrep`, each with `--only training` or `--allow GPTBot`.

## robots.txt

```js
import { robotsTxt } from "noaibot";

robotsTxt({ append: "User-agent: *\nAllow: /\nSitemap: https://example.com/sitemap.xml" });
```

```
# AI crawlers, blocked with noaibot: https://github.com/ckgiri/noaibot
User-agent: AddSearchBot
User-agent: AgentDataBot
…
User-agent: GPTBot
…
Disallow: /

User-agent: *
Allow: /
Sitemap: https://example.com/sitemap.xml
```

## Next.js

```ts
// app/robots.ts
import { robots } from "noaibot";

export default function () {
  return robots({ sitemap: "https://example.com/sitemap.xml" });
}
```

`robots()` returns the `MetadataRoute.Robots` object Next.js expects: one rule disallowing the AI bots, then your own `rules` (by default `{ userAgent: "*", allow: "/" }`).

```js
// next.config.js: send the legal opt-out headers on every page
import { nextHeaders } from "noaibot";

export default {
  async headers() {
    return nextHeaders({ policy: "https://example.com/ai-policy.json" });
  },
};
```

Add `block()` in `middleware.ts` (shown at the top) to turn away bots that ignore robots.txt.

## Block at the server

robots.txt asks politely. Bots that ignore it get a `403` from the blocker. `/robots.txt` itself stays readable, so well-behaved bots can still see your rules.

**Express, Connect and Node.js http**

```js
import express from "express";
import { noaibot } from "noaibot";

const app = express();
app.use(noaibot({ serveRobotsTxt: true })); // also answers /robots.txt
```

**Next.js middleware, Cloudflare Workers, Hono, Deno, Bun**: anything with a `Request`

```js
import { block } from "noaibot";

// Cloudflare Workers
export default {
  async fetch(request, env) {
    return block(request, { serveRobotsTxt: true }) ?? env.ASSETS.fetch(request);
  },
};

// Hono
app.use(async (c, next) => block(c.req.raw) ?? next());
```

**Just check a user agent**

```js
import { isAIBot } from "noaibot";

isAIBot(request.headers["user-agent"]);
// { name: "GPTBot", operator: "OpenAI", category: "training", respectsRobotsTxt: true, … } or null
```

## Legal opt-out (TDMRep)

robots.txt tells bots where not to go, but it says nothing about **rights**. EU copyright law (Article 4 of the DSM Directive) lets AI companies mine published text and data unless the rights holder has opted out **in a machine-readable way**. The W3C's [TDM Reservation Protocol](https://www.w3.org/community/reports/tdmrep/CG-FINAL-tdmrep-20240510/) (TDMRep) is the standard for that opt-out. noaibot sends it three ways:

```js
import { optOutHeaders, optOutHtml, tdmrepJson } from "noaibot";

optOutHeaders();  // { "tdm-reservation": "1", "x-robots-tag": "noai, noimageai" }
optOutHtml();     // <meta name="tdm-reservation" content="1"> and <meta name="robots" content="noai, noimageai">
tdmrepJson();     // the body of /.well-known/tdmrep.json: [{ "location": "/", "tdm-reservation": 1 }]
```

Or let the blocker do it all:

```js
app.use(noaibot({ optOut: true, serveRobotsTxt: true }));
// every response gets the headers, and /.well-known/tdmrep.json is served
```

Add `policy: "https://example.com/ai-policy.json"` to point to your licensing terms if you'd license AI use. `noai` and `noimageai` are not a standard, but some AI services and image sites honour them; turn them off with `noai: false`.

This isn't legal advice; whether the opt-out applies to you depends on where you and the AI company are.

## nginx, Apache, Caddy, HAProxy

Ready to copy from [files/](files), or generate your own selection:

```js
import { serverRules } from "noaibot";

serverRules("nginx", { categories: ["training"] });
```

| File | Where it goes |
|---|---|
| [files/nginx.conf](files/nginx.conf) | A `map` for the `http { }` block, plus `if ($noaibot) { return 403; }` in each `server { }` |
| [files/.htaccess](files/.htaccess) | Apache `.htaccess` or `<VirtualHost>` (needs mod_rewrite) |
| [files/Caddyfile](files/Caddyfile) | Inside your Caddy site block |
| [files/haproxy.txt](files/haproxy.txt) | `acl noaibot hdr_sub(user-agent) -f /etc/haproxy/noaibot.txt` then `http-request deny if noaibot` |
| [files/robots.txt](files/robots.txt) | Every bot |
| [files/robots-training-only.txt](files/robots-training-only.txt) | Only bots that collect training data |

## Choose what to block

Every bot has a category:

| Category | What it does | Examples |
|---|---|---|
| `training` | Collects pages to train AI models | GPTBot, ClaudeBot, CCBot, Google-Extended, Bytespider |
| `search` | Builds an AI search index, often linking back to you | OAI-SearchBot, PerplexityBot, Claude-SearchBot |
| `assistant` | Fetches a page when a person asks an AI about it | ChatGPT-User, Claude-User, Perplexity-User |
| `other` | Everything else, including general crawlers | GoogleOther, facebookexternalhit |

```js
// Block AI training, but stay visible in AI search and assistants
robotsTxt({ categories: ["training"] });
app.use(noaibot({ categories: ["training"] }));

// Block everything except a few
app.use(noaibot({ allow: ["facebookexternalhit", "Applebot"] }));
```

Categories of the best-known bots are set from their operators' documentation; for the rest they're a best guess from each bot's description. Check [files/table.md](files/table.md) for any bot you care about.

## Watch out

Some bots do more than AI. Blocking them has side effects, and each carries a `note`:

| Bot | Side effect of blocking it |
|---|---|
| `facebookexternalhit` | Breaks link previews on Facebook, Messenger and WhatsApp |
| `Applebot` | Removes you from Siri and Spotlight results. To opt out of Apple AI training only, block `Applebot-Extended` |
| `Amazonbot` | Also powers Alexa answers |
| `PetalBot` | Huawei's search engine |

Some names, like `Google-Extended` and `Applebot-Extended`, are **robots.txt-only**: Google and Apple crawl with their normal bots and only check these names in robots.txt. noaibot puts them in robots.txt and never tries to match them against user agents. Blocking them doesn't affect Google or Apple search.

## The list

```js
import { bots, updated } from "noaibot";

bots.length;      // 209
updated;          // "2026-12-01"
bots.find((b) => b.name === "GPTBot");
// { name: "GPTBot", operator: "OpenAI", operatorUrl: "https://openai.com", category: "training",
//   respectsRobotsTxt: true, purpose: "Scrapes data to train OpenAI's products.", … }
```

The full list with long descriptions is in [files/bots.json](files/bots.json) (also `import list from "noaibot/bots.json"`), and as a readable table in [files/table.md](files/table.md).

## API

| Export | What it does |
|---|---|
| `robotsTxt(options?)` | A robots.txt that disallows the selected bots; `append` adds your own rules |
| `noaibot(options?)` | Middleware for Express, Connect and Node.js http |
| `block(request, options?)` | For fetch handlers: returns a `Response` (blocked, robots.txt or tdmrep.json) or `undefined` |
| `isAIBot(userAgent, options?)` | The matching bot, or `null` |
| `serverRules(format, options?)` | Rules for `"nginx"`, `"apache"`, `"caddy"` or `"haproxy"` |
| `robots(options?)` / `nextHeaders(options?)` | For Next.js `app/robots.ts` and `next.config.js` |
| `optOutHeaders()`, `optOutMeta()`, `optOutHtml()`, `tdmrepJson()` | The legal opt-out signals; options: `policy`, `noai` |
| `checkSite(url, options?)` | Which AI bots a site's robots.txt lets in, and its opt-out signals |
| `parseRobots(text)` / `isAllowed(file, bot, path?)` | An RFC 9309 robots.txt parser |
| `bots`, `select(options?)`, `categories`, `updated` | The list, filtered by your options |
| `pattern(names)` | The regular expression source used for matching |

Options shared by all of them:

| Option | Default | What it does |
|---|---|---|
| `categories` | all | Only these categories: `"training"`, `"search"`, `"assistant"`, `"other"` |
| `allow` | none | Bot names to leave out, exact case |

Blocker options (`noaibot` and `block`):

| Option | Default | What it does |
|---|---|---|
| `status` | `403` | Status code for blocked bots |
| `message` | "AI crawlers are not allowed on this site." | Response body |
| `allowPaths` | `["/robots.txt", "/.well-known/tdmrep.json"]` | Paths bots may always read |
| `serveRobotsTxt` | `false` | Answer `GET /robots.txt` with the generated file (pass robots.txt options to customise it) |
| `optOut` | `false` | Serve `/.well-known/tdmrep.json` and, in `noaibot()`, add the opt-out headers to every response |
| `onBlock` | none | `(bot, userAgent) => void`, for logging |

## Credits

The bot list comes from [ai.robots.txt](https://github.com/ai-robots-txt/ai.robots.txt), a community project that tracks AI crawlers, used under the MIT License (see [LICENSE](LICENSE)). noaibot adds categories, side-effect notes, the matcher, the middleware and the server formats. To add a bot to the list, please [contribute to ai.robots.txt](https://github.com/ai-robots-txt/ai.robots.txt); noaibot picks up changes every week.

## Contributing

**noaibot is open source and contributions are welcome**: a wrong category, a missing side-effect note, a framework recipe or a user agent that's matched when it shouldn't be.

```bash
git clone https://github.com/ckgiri/noaibot.git
cd noaibot
npm install
npm test
npm run update && npm run generate   # refresh the list and the files
```

See [CONTRIBUTING.md](CONTRIBUTING.md). Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Sponsors

**Free and open source, MIT-licensed.** If this project saves you or your team time, sponsoring is the best way to give back. It funds maintenance, security fixes and new features across all my open-source packages, so they stay reliable, independent and free for everyone.

<p>
  <a href="https://github.com/sponsors/ckgiri"><img src="https://img.shields.io/badge/Sponsor-ckgiri-ea4aaa?logo=githubsponsors&logoColor=white" alt="Sponsor ckgiri on GitHub"></a>
</p>

| Sponsor as | You get |
|---|---|
| **A company** | Your logo here, with a link to your site, and early answers on issues that affect you |
| **An individual** | Your name here, and my thanks |

Thank you to everyone who supports this work. Your logo or name could be the first one here: [become a sponsor](https://github.com/sponsors/ckgiri).

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE) © CK Giri. The bot list: MIT © 2024 ai.robots.txt.
