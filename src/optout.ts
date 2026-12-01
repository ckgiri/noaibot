/**
 * Machine-readable "don't use my content for AI" signals.
 *
 * - TDM Reservation Protocol (TDMRep, W3C Community Group): reserves text-and-data-mining rights, the opt-out that
 *   EU copyright law (Article 4 of the DSM Directive) recognises when it is machine-readable.
 * - "noai" and "noimageai": non-standard robots directives, honoured by some AI services and image sites.
 */

export interface OptOutOptions {
  /** A URL to your TDM policy: the terms on which AI use may be licensed. Optional. */
  policy?: string;
  /** Also send the non-standard "noai, noimageai" robots directives. Default: true. */
  noai?: boolean;
}

/** HTTP response headers that carry the opt-out. Add them to every page. */
export function optOutHeaders(options: OptOutOptions = {}): Record<string, string> {
  const h: Record<string, string> = { "tdm-reservation": "1" };
  if (options.policy) h["tdm-policy"] = options.policy;
  if (options.noai !== false) h["x-robots-tag"] = "noai, noimageai";
  return h;
}

/** The same signals as HTML meta tags, as { name, content } pairs. */
export function optOutMeta(options: OptOutOptions = {}): { name: string; content: string }[] {
  const tags = [{ name: "tdm-reservation", content: "1" }];
  if (options.policy) tags.push({ name: "tdm-policy", content: options.policy });
  if (options.noai !== false) tags.push({ name: "robots", content: "noai, noimageai" });
  return tags;
}

const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** The meta tags as HTML, for the <head> of every page. */
export function optOutHtml(options: OptOutOptions = {}): string {
  return optOutMeta(options)
    .map((t) => `<meta name="${attr(t.name)}" content="${attr(t.content)}">`)
    .join("\n");
}

/** The body of /.well-known/tdmrep.json, reserving TDM rights for the whole site. */
export function tdmrepJson(options: Pick<OptOutOptions, "policy"> = {}): string {
  const entry: Record<string, unknown> = { location: "/", "tdm-reservation": 1 };
  if (options.policy) entry["tdm-policy"] = options.policy;
  return JSON.stringify([entry], null, 2) + "\n";
}
