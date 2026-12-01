import type { Bot, SelectOptions } from "./bots.js";
import { isAIBot } from "./match.js";
import { optOutHeaders, tdmrepJson, type OptOutOptions } from "./optout.js";
import { robotsTxt, type RobotsOptions } from "./robots.js";

export interface BlockOptions extends SelectOptions {
  /** HTTP status for blocked bots. Default: 403. */
  status?: number;
  /** Response body for blocked bots. Default: "AI crawlers are not allowed on this site." */
  message?: string;
  /** Paths bots may always read, so they can see your rules. Default: ["/robots.txt", "/.well-known/tdmrep.json"]. */
  allowPaths?: readonly string[];
  /** Answer GET /robots.txt with the generated file. Pass robots.txt options to customise it. Default: false. */
  serveRobotsTxt?: boolean | RobotsOptions;
  /**
   * Send the machine-readable AI opt-out: answer GET /.well-known/tdmrep.json, and (in noaibot() middleware)
   * add the tdm-reservation and X-Robots-Tag headers to every response. Pass options for a policy URL. Default: false.
   */
  optOut?: boolean | OptOutOptions;
  /** Called for every blocked request, e.g. for logging. */
  onBlock?: (bot: Bot, userAgent: string) => void;
}

const DEFAULT_MESSAGE = "AI crawlers are not allowed on this site.";
const TDMREP = "/.well-known/tdmrep.json";
const DEFAULT_ALLOW = ["/robots.txt", TDMREP];

const robotsBody = (o: BlockOptions) => robotsTxt(typeof o.serveRobotsTxt === "object" ? o.serveRobotsTxt : { categories: o.categories, allow: o.allow });
const optOutOptions = (o: BlockOptions): OptOutOptions => (typeof o.optOut === "object" ? o.optOut : {});
const isRead = (method: string) => method === "GET" || method === "HEAD";

/** A file noaibot serves itself (robots.txt or tdmrep.json), or undefined. */
function served(path: string, method: string, o: BlockOptions): { type: string; body: string } | undefined {
  if (!isRead(method)) return undefined;
  if (o.serveRobotsTxt && path === "/robots.txt") return { type: "text/plain; charset=utf-8", body: robotsBody(o) };
  if (o.optOut && path === TDMREP) return { type: "application/json", body: tdmrepJson(optOutOptions(o)) };
  return undefined;
}

/**
 * For fetch-style handlers: Next.js middleware, Cloudflare Workers, Hono, Deno, Bun.
 * Returns a Response to send (a block, robots.txt or tdmrep.json), or undefined to carry on.
 * To add the opt-out headers to your own responses, use optOutHeaders() (or nextHeaders() in next.config.js).
 *
 * ```js
 * // Next.js middleware.ts
 * export function middleware(request) {
 *   return block(request) ?? NextResponse.next();
 * }
 * ```
 */
export function block(request: Request, options: BlockOptions = {}): Response | undefined {
  let path = "/";
  try {
    path = new URL(request.url).pathname;
  } catch {
    /* keep "/" */
  }
  const file = served(path, request.method, options);
  if (file) return new Response(request.method === "HEAD" ? null : file.body, { headers: { "content-type": file.type } });
  if ((options.allowPaths ?? DEFAULT_ALLOW).includes(path)) return undefined;
  const ua = request.headers.get("user-agent") ?? "";
  const bot = isAIBot(ua, options);
  if (!bot) return undefined;
  options.onBlock?.(bot, ua);
  return new Response(options.message ?? DEFAULT_MESSAGE, { status: options.status ?? 403, headers: { "content-type": "text/plain; charset=utf-8" } });
}

interface NodeRequest {
  url?: string;
  method?: string;
  headers: Record<string, string | string[] | undefined>;
}
interface NodeResponse {
  statusCode: number;
  setHeader(name: string, value: string): unknown;
  end(body?: string): unknown;
}

/**
 * Middleware for Express, Connect, Fastify (with middie) and plain Node.js http.
 *
 * ```js
 * app.use(noaibot({ serveRobotsTxt: true, optOut: true }));
 * ```
 */
export function noaibot(options: BlockOptions = {}) {
  const headers = options.optOut ? Object.entries(optOutHeaders(optOutOptions(options))) : [];
  return (req: NodeRequest, res: NodeResponse, next?: (err?: unknown) => void) => {
    const path = (req.url ?? "/").split("?")[0] || "/";
    const method = (req.method ?? "GET").toUpperCase();
    for (const [k, v] of headers) res.setHeader(k, v);
    const file = served(path, method, options);
    if (file) {
      res.statusCode = 200;
      res.setHeader("content-type", file.type);
      res.end(method === "HEAD" ? undefined : file.body);
      return;
    }
    if (!(options.allowPaths ?? DEFAULT_ALLOW).includes(path)) {
      const raw = req.headers["user-agent"];
      const ua = Array.isArray(raw) ? raw.join(" ") : (raw ?? "");
      const bot = isAIBot(ua, options);
      if (bot) {
        options.onBlock?.(bot, ua);
        res.statusCode = options.status ?? 403;
        res.setHeader("content-type", "text/plain; charset=utf-8");
        res.end(options.message ?? DEFAULT_MESSAGE);
        return;
      }
    }
    next?.();
  };
}
