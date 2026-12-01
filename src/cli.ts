#!/usr/bin/env node
import type { Category } from "./bots.js";
import { categories } from "./bots.js";
import { checkSite } from "./check.js";
import { tdmrepJson } from "./optout.js";
import { robotsTxt } from "./robots.js";
import { serverRules, type ServerFormat } from "./server.js";

const HELP = `noaibot: keep AI crawlers off your site

Usage
  noaibot check <url>         Which AI bots can read a site, from its robots.txt, and its AI opt-out signals
  noaibot robots              Print a robots.txt that blocks AI bots
  noaibot nginx|apache|caddy|haproxy
                              Print blocking rules for a web server
  noaibot tdmrep              Print a /.well-known/tdmrep.json that reserves AI rights

Options
  --only <categories>   Comma-separated: training, search, assistant, other (default: all)
  --allow <names>       Comma-separated bot names to leave out
  --policy <url>        For tdmrep: a URL to your TDM licensing policy
  --json                For check: print the full report as JSON`;

function parse(argv: string[]) {
  const flags: Record<string, string | boolean> = {};
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a.startsWith("--")) {
      const key = a.slice(2);
      if (["only", "allow", "policy"].includes(key) && argv[i + 1] !== undefined) flags[key] = argv[++i]!;
      else flags[key] = true;
    } else rest.push(a);
  }
  return { flags, rest };
}

const list = (v: string | boolean | undefined) => (typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean) : undefined);

async function main(argv: string[]) {
  const { flags, rest } = parse(argv);
  const [cmd, arg] = rest;
  if (!cmd || flags.help) {
    console.log(HELP);
    return cmd ? 0 : 2;
  }
  const only = list(flags.only) as Category[] | undefined;
  const bad = only?.filter((c) => !categories.includes(c));
  if (bad?.length) {
    console.error(`Unknown category "${bad[0]}". Use ${categories.join(", ")}.`);
    return 2;
  }
  const sel = { categories: only, allow: list(flags.allow) };

  if (cmd === "robots") {
    process.stdout.write(robotsTxt(sel));
    return 0;
  }
  if (["nginx", "apache", "caddy", "haproxy"].includes(cmd)) {
    process.stdout.write(serverRules(cmd as ServerFormat, sel));
    return 0;
  }
  if (cmd === "tdmrep") {
    process.stdout.write(tdmrepJson({ policy: typeof flags.policy === "string" ? flags.policy : undefined }));
    return 0;
  }
  if (cmd === "check") {
    if (!arg) {
      console.error("Give a site, e.g. noaibot check https://example.com");
      return 2;
    }
    const url = /^https?:\/\//i.test(arg) ? arg : `https://${arg}`;
    const r = await checkSite(url, sel);
    if (flags.json) {
      console.log(JSON.stringify({ ...r, bots: r.bots.map((b) => ({ name: b.bot.name, operator: b.bot.operator, category: b.bot.category, allowed: b.allowed, group: b.group, rule: b.rule })) }, null, 2));
      return 0;
    }
    const lines = [`AI bot check for ${r.url}`, ""];
    lines.push(r.robotsTxt.found ? "robots.txt: found" : `robots.txt: not found (HTTP ${r.robotsTxt.status || "error"}), so every bot is allowed`);
    lines.push(`Blocked ${r.summary.blocked} of ${r.summary.total} AI bots:`);
    for (const c of categories) {
      const s = r.summary.byCategory[c];
      if (s.blocked + s.allowed) lines.push(`  ${c.padEnd(10)} ${String(s.blocked).padStart(3)} blocked, ${String(s.allowed).padStart(3)} allowed`);
    }
    const notable = ["GPTBot", "ClaudeBot", "CCBot", "Google-Extended", "PerplexityBot", "Bytespider", "meta-externalagent"];
    lines.push("", "Well-known bots:");
    for (const n of notable) {
      const b = r.bots.find((x) => x.bot.name === n);
      if (b) lines.push(`  ${(b.allowed ? "allowed" : "blocked").padEnd(8)} ${n.padEnd(20)} ${b.group === "none" ? "no rule" : `${b.rule || "no matching rule"} (${b.group === "*" ? "the * group" : "its own group"})`}`);
    }
    lines.push("", "AI opt-out signals:");
    lines.push(`  ${r.optOut.tdmrepJson ? "yes" : "no "} /.well-known/tdmrep.json`);
    lines.push(`  ${r.optOut.tdmReservationHeader ? "yes" : "no "} tdm-reservation header`);
    lines.push(`  ${r.optOut.noaiHeader ? "yes" : "no "} X-Robots-Tag: noai`);
    if (r.summary.allowed) lines.push("", "Block them: npx noaibot robots > robots.txt  (and noaibot() or block() for bots that ignore it)");
    console.log(lines.join("\n"));
    return 0;
  }
  console.error(`Unknown command "${cmd}".\n\n${HELP}`);
  return 2;
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(2);
  },
);
