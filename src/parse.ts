/** A parsed robots.txt, following RFC 9309. */
export interface RobotsFile {
  groups: { agents: string[]; rules: { allow: boolean; path: string }[] }[];
  sitemaps: string[];
}

/** Parses robots.txt text. Unknown lines and comments are ignored, as RFC 9309 asks. */
export function parseRobots(text: string): RobotsFile {
  const out: RobotsFile = { groups: [], sitemaps: [] };
  let current: RobotsFile["groups"][number] | undefined;
  let lastWasAgent = false;
  for (const raw of String(text ?? "").split(/\r\n|\r|\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const i = line.indexOf(":");
    if (i < 0) continue;
    const key = line.slice(0, i).trim().toLowerCase();
    const value = line.slice(i + 1).trim();
    if (key === "user-agent") {
      // Consecutive user-agent lines share one group.
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        out.groups.push(current);
      }
      current.agents.push(value);
      lastWasAgent = true;
    } else if (key === "allow" || key === "disallow") {
      lastWasAgent = false;
      if (!current) continue;
      // An empty Disallow allows everything; it adds no rule.
      if (value) current.rules.push({ allow: key === "allow", path: value });
    } else if (key === "sitemap") {
      if (value) out.sitemaps.push(value);
    } else {
      lastWasAgent = false;
    }
  }
  return out;
}

/** How a robots.txt path pattern matches: * is any run of characters, a trailing $ anchors the end. */
function matches(pattern: string, path: string): number {
  const anchored = pattern.endsWith("$");
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const re = new RegExp("^" + body.split("*").map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".*") + (anchored ? "$" : ""));
  return re.test(path) ? pattern.length : -1;
}

export interface RobotsDecision {
  allowed: boolean;
  /** Which group decided: the bot's own name, "*", or "none" when no group applies. */
  group: string;
  /** The deciding rule, e.g. "Disallow: /". Empty when nothing matched. */
  rule: string;
}

/**
 * Whether a bot may fetch a path, by RFC 9309: the group naming the bot (case-insensitive) wins over "*";
 * within it, the longest matching rule wins, and Allow wins a tie.
 */
export function isAllowed(file: RobotsFile, bot: string, path = "/"): RobotsDecision {
  const name = bot.toLowerCase();
  const own = file.groups.filter((g) => g.agents.some((a) => a.toLowerCase() === name));
  const groups = own.length ? own : file.groups.filter((g) => g.agents.includes("*"));
  const group = own.length ? bot : groups.length ? "*" : "none";
  let best: { allow: boolean; path: string; len: number } | undefined;
  for (const g of groups) {
    for (const r of g.rules) {
      const len = matches(r.path, path);
      if (len < 0) continue;
      if (!best || len > best.len || (len === best.len && r.allow && !best.allow)) best = { ...r, len };
    }
  }
  return { allowed: best ? best.allow : true, group, rule: best ? `${best.allow ? "Allow" : "Disallow"}: ${best.path}` : "" };
}
