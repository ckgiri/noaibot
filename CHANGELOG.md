# Changelog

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
