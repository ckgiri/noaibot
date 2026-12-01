import { select, type Bot, type SelectOptions } from "./bots.js";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

/**
 * A regular expression source that finds any of the names as a whole token in a user agent.
 * Case-sensitive, because bots send their exact names and a loose match would hit others
 * (the "Spider" bot must not match Sogou's "web spider").
 */
export function pattern(names: readonly string[]): string {
  const list = [...new Set(names)].sort((a, b) => b.length - a.length).map(escape);
  return `(?:^|[^A-Za-z0-9])(${list.join("|")})(?:$|[^A-Za-z0-9])`;
}

const cache = new Map<string, { re: RegExp; byName: Map<string, Bot> }>();

function matcher(options: SelectOptions) {
  const key = JSON.stringify([options.categories ?? null, options.allow ?? null]);
  let m = cache.get(key);
  if (!m) {
    const list = select(options).filter((b) => !b.robotsTxtOnly);
    m = { re: new RegExp(pattern(list.map((b) => b.name))), byName: new Map(list.map((b) => [b.name, b])) };
    if (cache.size > 50) cache.clear();
    cache.set(key, m);
  }
  return m;
}

/**
 * The AI bot a user agent belongs to, or null.
 *
 * ```js
 * isAIBot("Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)")
 * // { name: "GPTBot", operator: "OpenAI", category: "training", … }
 * isAIBot("Mozilla/5.0 (Windows NT 10.0; Win64; x64) … Chrome/131.0 Safari/537.36") // null
 * ```
 */
export function isAIBot(userAgent: string | null | undefined, options: SelectOptions = {}): Bot | null {
  if (typeof userAgent !== "string" || !userAgent) return null;
  const { re, byName } = matcher(options);
  const m = re.exec(userAgent);
  return m ? (byName.get(m[1]!) ?? null) : null;
}
