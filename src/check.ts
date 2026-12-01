import { select, type Bot, type Category, type SelectOptions } from "./bots.js";
import { isAllowed, parseRobots } from "./parse.js";

export interface SiteReport {
  url: string;
  robotsTxt: { found: boolean; status: number };
  /** Every AI bot, and whether the site's robots.txt lets it read the home page. */
  bots: { bot: Bot; allowed: boolean; group: string; rule: string }[];
  summary: { total: number; blocked: number; allowed: number; byCategory: Record<Category, { blocked: number; allowed: number }> };
  /** The site's machine-readable AI opt-out signals. */
  optOut: { tdmrepJson: boolean; tdmReservationHeader: boolean; noaiHeader: boolean };
}

async function get(url: string, timeoutMs: number) {
  try {
    const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(timeoutMs), headers: { "user-agent": "noaibot-check (+https://github.com/ckgiri/noaibot)" } });
    return { status: r.status, headers: r.headers, text: r.ok ? await r.text() : "" };
  } catch {
    return { status: 0, headers: new Headers(), text: "" };
  }
}

/**
 * Checks which AI bots a website lets in, by reading its robots.txt, tdmrep.json and home page headers.
 *
 * ```js
 * const report = await checkSite("https://example.com");
 * report.summary; // { total: 209, blocked: 12, allowed: 197, … }
 * ```
 */
export async function checkSite(site: string, options: SelectOptions & { timeoutMs?: number } = {}): Promise<SiteReport> {
  const origin = new URL(site).origin;
  const t = options.timeoutMs ?? 15_000;
  const [robots, tdm, home] = await Promise.all([get(origin + "/robots.txt", t), get(origin + "/.well-known/tdmrep.json", t), get(origin + "/", t)]);
  const file = parseRobots(robots.text);
  const list = select(options);
  const bots = list.map((bot) => ({ bot, ...isAllowed(file, bot.name, "/") }));
  const byCategory = { training: { blocked: 0, allowed: 0 }, search: { blocked: 0, allowed: 0 }, assistant: { blocked: 0, allowed: 0 }, other: { blocked: 0, allowed: 0 } };
  for (const b of bots) byCategory[b.bot.category][b.allowed ? "allowed" : "blocked"]++;
  let tdmrepJson = false;
  try {
    const j = JSON.parse(tdm.text);
    tdmrepJson = Array.isArray(j) && j.some((e) => e && Number(e["tdm-reservation"]) === 1);
  } catch {
    /* not present */
  }
  const blocked = bots.filter((b) => !b.allowed).length;
  return {
    url: origin,
    robotsTxt: { found: robots.status >= 200 && robots.status < 300, status: robots.status },
    bots,
    summary: { total: bots.length, blocked, allowed: bots.length - blocked, byCategory },
    optOut: {
      tdmrepJson,
      tdmReservationHeader: home.headers.get("tdm-reservation")?.trim() === "1",
      noaiHeader: /\bnoai\b/i.test(home.headers.get("x-robots-tag") ?? ""),
    },
  };
}
