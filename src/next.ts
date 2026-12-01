import { select, type SelectOptions } from "./bots.js";
import { optOutHeaders, type OptOutOptions } from "./optout.js";

/** One rule group, in the shape Next.js's MetadataRoute.Robots expects. */
export interface NextRobotsRule {
  userAgent?: string | string[];
  allow?: string | string[];
  disallow?: string | string[];
  crawlDelay?: number;
}

/** The object to export from app/robots.ts. Compatible with Next.js's MetadataRoute.Robots. */
export interface NextRobots {
  rules: NextRobotsRule | NextRobotsRule[];
  sitemap?: string | string[];
  host?: string;
}

export interface NextRobotsOptions extends SelectOptions {
  /** Your rules for everyone else. Default: [{ userAgent: "*", allow: "/" }]. */
  rules?: NextRobotsRule[];
  sitemap?: string | string[];
  host?: string;
}

/**
 * For Next.js app/robots.ts: disallows the AI bots, then adds your own rules.
 *
 * ```ts
 * // app/robots.ts
 * import { robots } from "noaibot";
 * export default function () {
 *   return robots({ sitemap: "https://example.com/sitemap.xml" });
 * }
 * ```
 */
export function robots(options: NextRobotsOptions = {}): NextRobots {
  const names = [...new Set(select(options).map((b) => b.name))];
  const out: NextRobots = {
    rules: [...(names.length ? [{ userAgent: names, disallow: "/" }] : []), ...(options.rules ?? [{ userAgent: "*", allow: "/" }])],
  };
  if (options.sitemap) out.sitemap = options.sitemap;
  if (options.host) out.host = options.host;
  return out;
}

/**
 * For next.config.js headers(): sends the AI opt-out headers on every page.
 *
 * ```js
 * // next.config.js
 * import { nextHeaders } from "noaibot";
 * export default { async headers() { return nextHeaders(); } };
 * ```
 */
export function nextHeaders(options: OptOutOptions & { source?: string } = {}) {
  return [{ source: options.source ?? "/:path*", headers: Object.entries(optOutHeaders(options)).map(([key, value]) => ({ key, value })) }];
}
