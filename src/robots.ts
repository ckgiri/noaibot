import { select, type SelectOptions } from "./bots.js";

export interface RobotsOptions extends SelectOptions {
  /** Your own robots.txt rules, added after the AI section (e.g. "User-agent: *\nAllow: /\nSitemap: …"). */
  append?: string;
  /** Add a comment line saying where the list comes from. Default: true. */
  comment?: boolean;
}

/**
 * A robots.txt that disallows the AI bots, with your own rules appended.
 *
 * ```js
 * robotsTxt({ categories: ["training"], append: "User-agent: *\nAllow: /" })
 * ```
 * Well-behaved bots follow it. To stop the ones that don't, block them on the server too.
 */
export function robotsTxt(options: RobotsOptions = {}): string {
  const names = [...new Set(select(options).map((b) => b.name))];
  const lines: string[] = [];
  if (options.comment !== false) lines.push("# AI crawlers, blocked with noaibot: https://github.com/ckgiri/noaibot");
  for (const n of names) lines.push(`User-agent: ${n}`);
  if (names.length) lines.push("Disallow: /");
  let out = lines.join("\n") + "\n";
  if (options.append?.trim()) out += "\n" + options.append.trim() + "\n";
  return out;
}
