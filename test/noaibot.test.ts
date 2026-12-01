import http from "node:http";
import { describe, expect, it } from "vitest";
import { block, bots, categories, isAIBot, noaibot, pattern, robotsTxt, select, serverRules } from "../src/index";

// User agents as the operators document them.
const AI = {
  GPTBot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.1; +https://openai.com/gptbot",
  "ChatGPT-User": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
  "OAI-SearchBot": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot",
  ClaudeBot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
  PerplexityBot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
  CCBot: "CCBot/2.0 (https://commoncrawl.org/faq/)",
  Bytespider: "Mozilla/5.0 (Linux; Android 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 (compatible; Bytespider; spider-feedback@bytedance.com)",
  "meta-externalagent": "meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)",
  facebookexternalhit: "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
  Applebot: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.1 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)",
};

// People and non-AI crawlers that must never be blocked.
const HUMANS_AND_SEARCH = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/116.0.1938.76 Safari/537.36",
  "DuckDuckBot/1.1; (+http://duckduckgo.com/duckduckbot.html)",
  "Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)",
  "Mozilla/5.0 (compatible; Baiduspider/2.0; +http://www.baidu.com/search/spider.html)",
  "Sogou web spider/4.0(+http://www.sogou.com/docs/help/webmasters.htm#07)",
  "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)",
  "Mozilla/5.0 (compatible; SemrushBot/7~bl; +http://www.semrush.com/bot.html)",
  "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
  "Twitterbot/1.0",
  "LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)",
  "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
  "WhatsApp/2.23.20.0",
  "TelegramBot (like TwitterBot)",
  "curl/8.4.0",
  "UptimeRobot/2.0; http://www.uptimerobot.com/",
  "",
];

describe("the list", () => {
  it("has the well-known bots with categories", () => {
    expect(bots.length).toBeGreaterThan(200);
    const by = (n: string) => bots.find((b) => b.name === n)!;
    expect(by("GPTBot")).toMatchObject({ operator: "OpenAI", category: "training", respectsRobotsTxt: true });
    expect(by("OAI-SearchBot").category).toBe("search");
    expect(by("ChatGPT-User").category).toBe("assistant");
    expect(by("Google-Extended")).toMatchObject({ category: "training", robotsTxtOnly: true });
    expect(by("facebookexternalhit").note).toContain("link previews");
    expect(by("Applebot").note).toContain("Siri");
    for (const b of bots) {
      expect(categories, b.name).toContain(b.category);
      expect(b.name.trim(), b.name).toBe(b.name);
    }
  });

  it("selects by category and allow-list", () => {
    expect(select({ categories: ["training"] }).every((b) => b.category === "training")).toBe(true);
    expect(select({ allow: ["GPTBot"] }).some((b) => b.name === "GPTBot")).toBe(false);
    expect(select().length).toBe(bots.length);
  });
});

describe("isAIBot", () => {
  it("recognises AI crawlers from their real user agents", () => {
    for (const [name, ua] of Object.entries(AI)) expect(isAIBot(ua)?.name, name).toBe(name);
  });

  it("never matches browsers, search engines, previews or tools", () => {
    for (const ua of HUMANS_AND_SEARCH) expect(isAIBot(ua), ua).toBeNull();
  });

  it("matches whole tokens only, and exact case", () => {
    expect(isAIBot("Mozilla/5.0 (compatible; NotGPTBotish/1.0)")).toBeNull();
    expect(isAIBot("Mozilla/5.0 (compatible; MyGPTBot/1.0)")).toBeNull();
    expect(isAIBot("Mozilla/5.0 (compatible; gptbot/1.0)")).toBeNull();
    expect(isAIBot("Spider/1.0")?.name).toBe("Spider");
    expect(isAIBot("Sogou web spider/4.0")).toBeNull();
  });

  it("can find every bot that sends its name", () => {
    for (const b of bots) {
      if (b.robotsTxtOnly) continue;
      expect(isAIBot(`Mozilla/5.0 (compatible; ${b.name}/1.0; +https://example.com)`), b.name).not.toBeNull();
    }
  });

  it("never matches robots.txt-only names", () => {
    expect(isAIBot("Google-Extended/1.0")).toBeNull();
  });

  it("filters by category and allow-list", () => {
    expect(isAIBot(AI.GPTBot, { categories: ["search"] })).toBeNull();
    expect(isAIBot(AI["OAI-SearchBot"], { categories: ["search"] })?.name).toBe("OAI-SearchBot");
    expect(isAIBot(AI.facebookexternalhit, { allow: ["facebookexternalhit"] })).toBeNull();
  });

  it("handles missing user agents", () => {
    expect(isAIBot(undefined)).toBeNull();
    expect(isAIBot(null)).toBeNull();
    expect(isAIBot(42 as never)).toBeNull();
  });
});

describe("robots.txt", () => {
  it("lists the bots and disallows them", () => {
    const txt = robotsTxt();
    expect(txt.startsWith("# AI crawlers, blocked with noaibot")).toBe(true);
    expect(txt).toContain("User-agent: GPTBot\n");
    expect(txt).toContain("User-agent: Google-Extended\n");
    expect(txt.trimEnd().endsWith("Disallow: /")).toBe(true);
  });

  it("filters, appends and drops the comment", () => {
    const txt = robotsTxt({ categories: ["training"], append: "User-agent: *\nAllow: /", comment: false });
    expect(txt).toContain("User-agent: GPTBot");
    expect(txt).not.toContain("User-agent: OAI-SearchBot");
    expect(txt.startsWith("User-agent:")).toBe(true);
    expect(txt.endsWith("\n\nUser-agent: *\nAllow: /\n")).toBe(true);
  });
});

describe("block (fetch handlers)", () => {
  const req = (ua: string, path = "/", method = "GET") => new Request(`https://example.com${path}`, { method, headers: { "user-agent": ua } });

  it("blocks AI bots with 403 and lets everyone else through", async () => {
    const res = block(req(AI.GPTBot))!;
    expect(res.status).toBe(403);
    expect(await res.text()).toBe("AI crawlers are not allowed on this site.");
    expect(block(req(HUMANS_AND_SEARCH[0]!))).toBeUndefined();
  });

  it("always lets bots read robots.txt, and can serve it", async () => {
    expect(block(req(AI.GPTBot, "/robots.txt"))).toBeUndefined();
    const res = block(req(AI.GPTBot, "/robots.txt"), { serveRobotsTxt: true })!;
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("User-agent: GPTBot");
  });

  it("takes options and reports blocks", () => {
    const seen: string[] = [];
    const res = block(req(AI.ClaudeBot), { status: 402, message: "Pay to crawl", onBlock: (b) => seen.push(b.name) })!;
    expect(res.status).toBe(402);
    expect(seen).toEqual(["ClaudeBot"]);
    expect(block(req(AI.GPTBot), { categories: ["search"] })).toBeUndefined();
  });
});

describe("noaibot (Express and Node.js middleware)", () => {
  it("works in a real Node.js server", async () => {
    const mw = noaibot({ serveRobotsTxt: true });
    const server = http.createServer((rq, rs) => mw(rq, rs, () => rs.end("hello")));
    await new Promise<void>((r) => server.listen(0, r));
    const port = (server.address() as { port: number }).port;
    const get = async (ua: string, path = "/") => {
      const r = await fetch(`http://127.0.0.1:${port}${path}`, { headers: { "user-agent": ua } });
      return [r.status, await r.text()] as const;
    };
    try {
      expect(await get(AI.PerplexityBot)).toEqual([403, "AI crawlers are not allowed on this site."]);
      expect(await get(HUMANS_AND_SEARCH[1]!)).toEqual([200, "hello"]);
      expect(await get(HUMANS_AND_SEARCH[6]!)).toEqual([200, "hello"]);
      const [status, body] = await get(AI.PerplexityBot, "/robots.txt?x=1");
      expect(status).toBe(200);
      expect(body).toContain("User-agent: PerplexityBot");
    } finally {
      server.close();
    }
  });
});

describe("server rules", () => {
  it("writes a valid pattern for every format", () => {
    const re = new RegExp(pattern(["GPTBot", "Kangaroo Bot", "iaskspider/2.0", "quillbot.com"]));
    expect(re.test("x (compatible; Kangaroo Bot/1.0)")).toBe(true);
    expect(re.test("iaskspider/2.0 (+https://iask.ai)")).toBe(true);
    expect(re.test("see quillbot.com)")).toBe(true);
    expect(re.test("quillbotXcom")).toBe(false);
    expect(serverRules("nginx")).toContain("map $http_user_agent $noaibot {");
    expect(serverRules("apache")).toContain('RewriteCond "%{HTTP_USER_AGENT}" "(?:^|');
    expect(serverRules("caddy")).toContain("respond @noaibot 403");
    expect(serverRules("haproxy").split("\n")).toContain("GPTBot");
    expect(serverRules("haproxy")).not.toContain("Google-Extended");
    expect(() => serverRules("iis" as never)).toThrow(/unknown server format/);
  });

  it("server patterns agree with isAIBot on real user agents", () => {
    const line = serverRules("caddy").split("\n").find((l) => l.includes("header_regexp"))!;
    const re = new RegExp(line.slice(line.indexOf('"') + 1, line.lastIndexOf('"')).replace(/\\"/g, '"'));
    for (const ua of Object.values(AI)) expect(re.test(ua), ua).toBe(true);
    for (const ua of HUMANS_AND_SEARCH) expect(re.test(ua), ua).toBe(false);
  });
});
