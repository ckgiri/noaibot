import type { Bot, SelectOptions } from "./bots.js";
import { isAIBot } from "./match.js";
import { robotsTxt, type RobotsOptions } from "./robots.js";

export interface BlockOptions extends SelectOptions {
  /** HTTP status for blocked bots. Default: 403. */
  status?: number;
  /** Response body for blocked bots. Default: "AI crawlers are not allowed on this site." */
  message?: string;
  /** Paths bots may always read, so they can see your robots.txt. Default: ["/robots.txt"]. */
  allowPaths?: readonly string[];
  /** Answer GET /robots.txt with the generated file. Pass robots.txt options to customise it. Default: false. */
  serveRobotsTxt?: boolean | RobotsOptions;
  /** Called for every blocked request, e.g. for logging. */
  onBlock?: (bot: Bot, userAgent: string) => void;
}

const DEFAULT_MESSAGE = "AI crawlers are not allowed on this site.";

function robotsBody(o: BlockOptions) {
  return robotsTxt(typeof o.serveRobotsTxt === "object" ? o.serveRobotsTxt : { categories: o.categories, allow: o.allow });
}

/**
 * For fetch-style handlers: Next.js middleware, Cloudflare Workers, Hono, Deno, Bun.
 * Returns a Response to send (a block, or the robots.txt), or undefined to carry on.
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
  if (options.serveRobotsTxt && path === "/robots.txt" && (request.method === "GET" || request.method === "HEAD")) {
    return new Response(request.method === "HEAD" ? null : robotsBody(options), { headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  if ((options.allowPaths ?? ["/robots.txt"]).includes(path)) return undefined;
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
 * app.use(noaibot());
 * ```
 */
export function noaibot(options: BlockOptions = {}) {
  return (req: NodeRequest, res: NodeResponse, next?: (err?: unknown) => void) => {
    const path = (req.url ?? "/").split("?")[0] || "/";
    const method = (req.method ?? "GET").toUpperCase();
    if (options.serveRobotsTxt && path === "/robots.txt" && (method === "GET" || method === "HEAD")) {
      res.statusCode = 200;
      res.setHeader("content-type", "text/plain; charset=utf-8");
      res.end(method === "HEAD" ? undefined : robotsBody(options));
      return;
    }
    if (!(options.allowPaths ?? ["/robots.txt"]).includes(path)) {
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
