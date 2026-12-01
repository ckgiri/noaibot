import { select, type SelectOptions } from "./bots.js";
import { pattern } from "./match.js";

/** Server formats noaibot can write blocking rules for. */
export type ServerFormat = "nginx" | "apache" | "caddy" | "haproxy";

const names = (o: SelectOptions) => [...new Set(select(o).filter((b) => !b.robotsTxtOnly).map((b) => b.name))];

/**
 * Blocking rules for a web server, so bots that ignore robots.txt are refused before they reach your app.
 *
 * ```js
 * serverRules("nginx")   // a map block plus an "if" to return 403
 * ```
 */
export function serverRules(format: ServerFormat, options: SelectOptions = {}): string {
  const list = names(options);
  const re = pattern(list);
  const head = "# AI crawlers, blocked with noaibot: https://github.com/ckgiri/noaibot";
  switch (format) {
    case "nginx":
      return [
        head,
        "# 1. In the http { } block:",
        "map $http_user_agent $noaibot {",
        "    default 0;",
        `    "~${re.replace(/"/g, '\\"')}" 1;`,
        "}",
        "",
        "# 2. In each server { } block:",
        "# if ($noaibot) { return 403; }",
        "",
      ].join("\n");
    case "apache":
      return [head, "# For .htaccess or a <VirtualHost> (needs mod_rewrite).", "RewriteEngine On", `RewriteCond "%{HTTP_USER_AGENT}" "${re.replace(/"/g, '\\"')}"`, "RewriteRule !^/?robots\\.txt$ - [F]", ""].join("\n");
    case "caddy":
      return [head, "# Inside your site block.", "@noaibot {", `    header_regexp User-Agent "${re.replace(/"/g, '\\"')}"`, "    not path /robots.txt", "}", "respond @noaibot 403", ""].join("\n");
    case "haproxy":
      // One substring per line for: acl noaibot hdr_sub(user-agent) -f /etc/haproxy/noaibot.txt
      return list.join("\n") + "\n";
    default:
      throw new TypeError(`noaibot: unknown server format "${String(format)}". Use nginx, apache, caddy or haproxy.`);
  }
}
