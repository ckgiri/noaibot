// Updates data/bots.json from the ai.robots.txt project (MIT License, Copyright (c) 2024 ai.robots.txt).
// Usage: node scripts/update.mjs
// Adds what noaibot needs on top: a category, robots.txt-only flags and side-effect notes.
import { writeFileSync } from "node:fs";

const SOURCE = "https://raw.githubusercontent.com/ai-robots-txt/ai.robots.txt/main/robots.json";

/** Categories for well-known bots, from each operator's documentation. Everything else is inferred from its description. */
const KNOWN = {
  GPTBot: "training",
  "OAI-SearchBot": "search",
  "ChatGPT-User": "assistant",
  "ChatGPT Agent": "assistant",
  ClaudeBot: "training",
  "anthropic-ai": "training",
  "Claude-Web": "training",
  "Claude-SearchBot": "search",
  "Claude-User": "assistant",
  PerplexityBot: "search",
  "Perplexity-User": "assistant",
  "Google-Extended": "training",
  "Applebot-Extended": "training",
  Applebot: "search",
  CCBot: "training",
  Bytespider: "training",
  "Meta-ExternalAgent": "training",
  "meta-externalagent": "training",
  "Meta-ExternalFetcher": "assistant",
  "meta-externalfetcher": "assistant",
  FacebookBot: "training",
  facebookexternalhit: "other",
  Amazonbot: "search",
  DuckAssistBot: "assistant",
  "MistralAI-User": "assistant",
  "MistralAI-User/1.0": "assistant",
  "MistralAI-Training": "training",
  "MistralAI-Index": "search",
  "cohere-training-data-crawler": "training",
  "cohere-ai": "assistant",
  YouBot: "search",
  PetalBot: "search",
  Timpibot: "training",
  img2dataset: "training",
  "Ai2Bot-Dolma": "training",
  GoogleOther: "other",
  "GoogleOther-Image": "other",
  "GoogleOther-Video": "other",
};

/** Names that only appear in robots.txt; these crawlers don't send them as user agents. */
const TOKEN_ONLY = new Set(["Google-Extended", "Applebot-Extended", "Webzio-Extended", "webzio-extended", "__usage_ai-training"]);

/** Blocking these has effects beyond AI. */
const NOTES = {
  facebookexternalhit: "Also makes link previews on Facebook, Messenger and WhatsApp. Blocking it breaks your previews there.",
  Applebot: "Apple's search crawler for Siri and Spotlight. Blocking it removes you from Apple search results. To opt out of Apple AI training only, block Applebot-Extended.",
  Amazonbot: "Also powers Alexa answers.",
  PetalBot: "Huawei's search engine crawler (Petal Search).",
  GoogleOther: "A general Google crawler for research and development, not Google Search.",
  YandexAdditional: "Yandex's crawler for AI features; Yandex Search uses YandexBot.",
  YandexAdditionalBot: "Yandex's crawler for AI features; Yandex Search uses YandexBot.",
};

const link = (s) => {
  const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec((s ?? "").trim());
  return m ? { text: m[1], url: m[2] } : { text: (s ?? "").trim(), url: undefined };
};

/** Infers a category: the bot's name first (most reliable), then clear phrases in its description. */
function infer(name, fn, desc) {
  if (/search|index/i.test(name)) return "search";
  if (/train|dolma|dataset/i.test(name)) return "training";
  if (/(-|\b)user\b|user$|agent|fetcher|assistant/i.test(name)) return "assistant";
  const t = `${fn} ${desc}`.toLowerCase();
  if (/on behalf of|user[- ]initiated|when a user|in response to (a |the )?user|user requests?|requested by (a |the )?user|users? (ask|request)/.test(t)) return "assistant";
  if (/\btrain|dataset|data set|machine learning|\bllms?\b|model training/.test(t)) return "training";
  if (/search|index|answer engine/.test(t)) return "search";
  return "other";
}

const res = await fetch(SOURCE);
if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
const source = await res.json();

const bots = Object.entries(source)
  .filter(([name]) => !name.startsWith("__"))
  .map(([name, b]) => {
    const op = link(b.operator);
    const respect = link(b.respect);
    const r = respect.text.toLowerCase();
    return {
      name,
      operator: op.text || "Unknown",
      ...(op.url ? { operatorUrl: op.url } : {}),
      category: KNOWN[name] ?? infer(name, b.function ?? "", b.description ?? ""),
      respectsRobotsTxt: r.startsWith("yes") ? true : r.startsWith("no") ? false : null,
      ...(respect.url ? { docsUrl: respect.url } : {}),
      purpose: (b.function ?? "").trim(),
      description: (b.description ?? "").trim(),
      ...(TOKEN_ONLY.has(name) ? { robotsTxtOnly: true } : {}),
      ...(NOTES[name] ? { note: NOTES[name] } : {}),
    };
  })
  .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.name.localeCompare(b.name));

const counts = bots.reduce((m, b) => ((m[b.category] = (m[b.category] ?? 0) + 1), m), {});
const updated = new Date().toISOString().slice(0, 10);
writeFileSync(new URL("../data/bots.json", import.meta.url), JSON.stringify({ source: SOURCE, updated, bots }, null, 2) + "\n");
// The package bundles a compact copy (no long descriptions) to stay small; the full list ships as noaibot/bots.json.
const compact = bots.map(({ description, ...rest }) => rest);
writeFileSync(new URL("../data/bots.compact.json", import.meta.url), JSON.stringify({ updated, bots: compact }) + "\n");
console.log(`${bots.length} bots`, JSON.stringify(counts));
