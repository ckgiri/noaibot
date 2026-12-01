import http from "node:http";
import { describe, expect, it } from "vitest";
import { block, bots, checkSite, isAllowed, nextHeaders, noaibot, optOutHeaders, optOutHtml, optOutMeta, parseRobots, robots, tdmrepJson } from "../src/index";

const GPTBOT = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.1; +https://openai.com/gptbot";
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

describe("opt-out signals", () => {
  it("headers", () => {
    expect(optOutHeaders()).toEqual({ "tdm-reservation": "1", "x-robots-tag": "noai, noimageai" });
    expect(optOutHeaders({ policy: "https://example.com/tdm.json", noai: false })).toEqual({ "tdm-reservation": "1", "tdm-policy": "https://example.com/tdm.json" });
  });

  it("meta tags, escaped", () => {
    expect(optOutMeta()).toEqual([
      { name: "tdm-reservation", content: "1" },
      { name: "robots", content: "noai, noimageai" },
    ]);
    expect(optOutHtml({ policy: 'https://x.test/?a="b"&c' })).toBe(
      '<meta name="tdm-reservation" content="1">\n<meta name="tdm-policy" content="https://x.test/?a=&quot;b&quot;&amp;c">\n<meta name="robots" content="noai, noimageai">',
    );
  });

  it("tdmrep.json", () => {
    expect(JSON.parse(tdmrepJson())).toEqual([{ location: "/", "tdm-reservation": 1 }]);
    expect(JSON.parse(tdmrepJson({ policy: "https://example.com/policy.json" }))[0]["tdm-policy"]).toBe("https://example.com/policy.json");
  });
});

describe("Next.js helpers", () => {
  it("robots() returns the MetadataRoute.Robots shape", () => {
    const r = robots({ sitemap: "https://example.com/sitemap.xml" });
    const rules = r.rules as { userAgent: string[]; disallow?: string; allow?: string }[];
    expect(rules[0]!.disallow).toBe("/");
    expect(rules[0]!.userAgent).toContain("GPTBot");
    expect(rules[0]!.userAgent).toContain("Google-Extended");
    expect(rules[1]).toEqual({ userAgent: "*", allow: "/" });
    expect(r.sitemap).toBe("https://example.com/sitemap.xml");
    const training = robots({ categories: ["training"], rules: [{ userAgent: "*", disallow: "/admin" }] });
    expect((training.rules as { userAgent: string[] }[])[0]!.userAgent).not.toContain("OAI-SearchBot");
    expect((training.rules as unknown[])[1]).toEqual({ userAgent: "*", disallow: "/admin" });
  });

  it("nextHeaders() returns the next.config.js shape", () => {
    expect(nextHeaders()).toEqual([
      {
        source: "/:path*",
        headers: [
          { key: "tdm-reservation", value: "1" },
          { key: "x-robots-tag", value: "noai, noimageai" },
        ],
      },
    ]);
  });
});

describe("robots.txt parser (RFC 9309)", () => {
  const file = parseRobots(
    [
      "# comment",
      "User-agent: GPTBot",
      "User-agent: CCBot",
      "Disallow: /",
      "",
      "User-agent: ClaudeBot",
      "Disallow: /private",
      "Allow: /private/ok",
      "",
      "User-agent: *",
      "Disallow: /admin   # trailing comment",
      "Allow: /",
      "Disallow: /*.pdf$",
      "",
      "User-agent: PerplexityBot",
      "Disallow:",
      "",
      "Sitemap: https://example.com/sitemap.xml",
    ].join("\r\n"),
  );

  it("parses groups, shared agents and sitemaps", () => {
    expect(file.groups.map((g) => g.agents)).toEqual([["GPTBot", "CCBot"], ["ClaudeBot"], ["*"], ["PerplexityBot"]]);
    expect(file.sitemaps).toEqual(["https://example.com/sitemap.xml"]);
  });

  it("uses the bot's own group, case-insensitively", () => {
    expect(isAllowed(file, "GPTBot")).toEqual({ allowed: false, group: "GPTBot", rule: "Disallow: /" });
    expect(isAllowed(file, "ccbot").allowed).toBe(false);
  });

  it("picks the longest match, and Allow wins ties", () => {
    expect(isAllowed(file, "ClaudeBot", "/private/x").allowed).toBe(false);
    expect(isAllowed(file, "ClaudeBot", "/private/ok/page").allowed).toBe(true);
    expect(isAllowed(file, "ClaudeBot", "/").allowed).toBe(true);
    const tie = parseRobots("User-agent: *\nDisallow: /a\nAllow: /a");
    expect(isAllowed(tie, "X", "/a").allowed).toBe(true);
  });

  it("falls back to *, with wildcards and $", () => {
    expect(isAllowed(file, "SomeBot", "/admin/users")).toMatchObject({ allowed: false, group: "*" });
    expect(isAllowed(file, "SomeBot", "/docs/a.pdf").allowed).toBe(false);
    expect(isAllowed(file, "SomeBot", "/docs/a.pdf?x").allowed).toBe(true);
    expect(isAllowed(file, "SomeBot", "/").allowed).toBe(true);
  });

  it("treats an empty Disallow as allow-all, and no file as allow-all", () => {
    expect(isAllowed(file, "PerplexityBot")).toEqual({ allowed: true, group: "PerplexityBot", rule: "" });
    expect(isAllowed(parseRobots(""), "GPTBot")).toEqual({ allowed: true, group: "none", rule: "" });
  });

  it("agrees with noaibot's own robots.txt", () => {
    const own = parseRobots(robotsTxtText());
    for (const b of bots) expect(isAllowed(own, b.name).allowed, b.name).toBe(false);
    expect(isAllowed(own, "Googlebot").allowed).toBe(true);
  });
});

import { robotsTxt } from "../src/index";
function robotsTxtText() {
  return robotsTxt({ append: "User-agent: *\nAllow: /" });
}

describe("blockers with optOut", () => {
  it("block() serves tdmrep.json and lets bots read it", async () => {
    const req = (path: string, ua = GPTBOT) => new Request(`https://example.com${path}`, { headers: { "user-agent": ua } });
    const res = block(req("/.well-known/tdmrep.json"), { optOut: { policy: "https://example.com/p.json" } })!;
    expect(res.headers.get("content-type")).toBe("application/json");
    expect(JSON.parse(await res.text())[0]["tdm-policy"]).toBe("https://example.com/p.json");
    expect(block(req("/.well-known/tdmrep.json"))).toBeUndefined(); // readable even without optOut
    expect(block(req("/"))!.status).toBe(403);
  });

  it("noaibot() adds the headers to every response", async () => {
    const mw = noaibot({ optOut: true, serveRobotsTxt: true });
    const server = http.createServer((rq, rs) => mw(rq, rs, () => rs.end("page")));
    await new Promise<void>((r) => server.listen(0, r));
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    try {
      const page = await fetch(base + "/", { headers: { "user-agent": CHROME } });
      expect(await page.text()).toBe("page");
      expect(page.headers.get("tdm-reservation")).toBe("1");
      expect(page.headers.get("x-robots-tag")).toBe("noai, noimageai");
      const blocked = await fetch(base + "/", { headers: { "user-agent": GPTBOT } });
      expect(blocked.status).toBe(403);
      expect(blocked.headers.get("tdm-reservation")).toBe("1");
      const tdm = await fetch(base + "/.well-known/tdmrep.json", { headers: { "user-agent": GPTBOT } });
      expect(await tdm.json()).toEqual([{ location: "/", "tdm-reservation": 1 }]);
    } finally {
      server.close();
    }
  });
});

describe("checkSite", () => {
  it("reports robots.txt decisions and opt-out signals from a real server", async () => {
    const server = http.createServer((rq, rs) => {
      if (rq.url === "/robots.txt") return rs.end("User-agent: GPTBot\nUser-agent: CCBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n");
      if (rq.url === "/.well-known/tdmrep.json") return rs.end(tdmrepJson());
      rs.setHeader("tdm-reservation", "1");
      rs.end("home");
    });
    await new Promise<void>((r) => server.listen(0, r));
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    try {
      const r = await checkSite(base + "/some/page");
      expect(r.url).toBe(base);
      expect(r.robotsTxt).toEqual({ found: true, status: 200 });
      expect(r.bots.find((b) => b.bot.name === "GPTBot")).toMatchObject({ allowed: false, group: "GPTBot", rule: "Disallow: /" });
      expect(r.bots.find((b) => b.bot.name === "ClaudeBot")).toMatchObject({ allowed: true, group: "*" });
      expect(r.summary).toMatchObject({ total: bots.length, blocked: 2, allowed: bots.length - 2 });
      expect(r.optOut).toEqual({ tdmrepJson: true, tdmReservationHeader: true, noaiHeader: false });
    } finally {
      server.close();
    }
  });

  it("handles a site that doesn't answer", async () => {
    const r = await checkSite("http://127.0.0.1:9", { timeoutMs: 2000 });
    expect(r.robotsTxt.found).toBe(false);
    expect(r.summary.blocked).toBe(0);
  });
});
