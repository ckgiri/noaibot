import data from "../data/bots.compact.json";

/** What the bot is for. Well-known bots are set from their operators' documentation; others are a best guess from their description. */
export type Category = "training" | "search" | "assistant" | "other";

export interface Bot {
  /** The user agent token, e.g. "GPTBot". */
  name: string;
  /** Who runs it, e.g. "OpenAI". */
  operator: string;
  operatorUrl?: string;
  category: Category;
  /** Whether it follows robots.txt: true, false, or null when unknown. */
  respectsRobotsTxt: boolean | null;
  /** The operator's documentation about the bot, when known. */
  docsUrl?: string;
  /** What it does, in a few words. */
  purpose: string;
  /** The long description is in noaibot/bots.json; the bundled list leaves it out to stay small. */
  description?: string;
  /** Only a robots.txt name: the crawler never sends it as a user agent (e.g. Google-Extended). */
  robotsTxtOnly?: boolean;
  /** An effect of blocking it beyond AI, e.g. broken link previews. */
  note?: string;
}

/** Every known AI bot, sorted by name. */
export const bots: readonly Bot[] = data.bots as Bot[];

/** The date the list was last updated, e.g. "2026-12-01". */
export const updated: string = data.updated;

export const categories: readonly Category[] = ["training", "search", "assistant", "other"];

export interface SelectOptions {
  /** Only these categories. Default: all. */
  categories?: readonly Category[];
  /** Bot names to leave out, e.g. ["facebookexternalhit", "Applebot"]. Case-sensitive. */
  allow?: readonly string[];
}

/** The bots that match the options. */
export function select(options: SelectOptions = {}): Bot[] {
  const cats = options.categories ? new Set(options.categories) : undefined;
  const allow = new Set(options.allow ?? []);
  return bots.filter((b) => (!cats || cats.has(b.category)) && !allow.has(b.name));
}
