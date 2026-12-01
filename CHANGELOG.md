# Changelog

## 1.1.0

- Legal opt-out: the W3C TDM Reservation Protocol as headers (`tdm-reservation`, `tdm-policy`), meta tags and `/.well-known/tdmrep.json`, plus `noai, noimageai`. `optOutHeaders()`, `optOutMeta()`, `optOutHtml()`, `tdmrepJson()`, and an `optOut` option for the blockers.
- Next.js: `robots()` for `app/robots.ts` and `nextHeaders()` for `next.config.js`.
- `noaibot` command: `check <url>` reports which AI bots a site lets in and its opt-out signals; `robots`, `nginx`, `apache`, `caddy`, `haproxy` and `tdmrep` print ready-made files.
- `checkSite()`, and an RFC 9309 robots.txt parser: `parseRobots()` and `isAllowed()`.
- `/.well-known/tdmrep.json` is now always readable by bots, like robots.txt.

## 1.0.1

- README: logo and screenshot.
- No code changes.

## 1.0.0

First release.

- A list of 209 AI bots from ai.robots.txt, with categories (training, search, assistant, other), robots.txt-only flags and side-effect notes.
- `robotsTxt()`: a robots.txt for the selected bots, with your own rules appended.
- `noaibot()`: middleware for Express, Connect and Node.js http. `block()`: for Next.js middleware, Cloudflare Workers, Hono, Deno and Bun. Both can serve the generated robots.txt.
- `isAIBot()`: whole-token, exact-case matching, tested against real browsers, search engines and link-preview bots.
- `serverRules()` and ready-made files for nginx, Apache, Caddy and HAProxy.
- A weekly workflow that refreshes the list.
