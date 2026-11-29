// Download Tesla's SEC filings that report vehicle production and deliveries, and
// save what the build needs from each one into archive/.
//   node scripts/fetch.mjs        (no dependencies; Node 18+)
//
// Source: SEC EDGAR, Tesla, Inc. (CIK 0001318605).
//   1. The filing list: https://data.sec.gov/submissions/CIK0001318605.json (+ the older page it links).
//   2. Every 8-K with item 2.02 since 2015: its exhibit 99.1 is either a production and
//      deliveries release (filed in the first ten days of a quarter) or a quarterly
//      update deck / shareholder letter (filed with the earnings, later in the month).
//   3. Every 10-Q and 10-K since 2015: the primary document.
//
// Raw filings are cached in cache/ (git-ignored; reused on later runs). For each filing,
// archive/filings.csv records the URL, byte size and sha256, and archive/extracts/<accession>.txt
// keeps the text the build reads:
//   - releases: the whole release as text, plus its tables (one row per line, cells tab-separated);
//   - decks: each operational-summary row ("Total deliveries 1 2 3 4 5"); for shareholder letters
//     before 2019 with no such row, each sentence naming a vehicle count with a production or
//     delivery word (the build checks archive/letter-extract.csv quotes against these);
//   - 10-Q/10-K: each sentence giving vehicles produced/delivered in the year or a quarter.
// scripts/build.mjs rebuilds the CSVs from archive/ alone.
//
// User-Agent: SEC refuses requests without a contact email and returns 403 to the DataHub
// house User-Agent, so EDGAR requests send "DataHub Research hello@datahub.io" (approved
// for SEC by Rufus Pollock, 20 Nov 2026). SEC asks for at most 10 requests a second; this
// waits 250 ms between requests (at most 4 a second).

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CIK, accNoDash, docUrl, flatText, tables, toCsv } from "./lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = join(ROOT, "cache");
const ARCHIVE = join(ROOT, "archive");
const EXTRACTS = join(ARCHIVE, "extracts");
const UA = "DataHub Research hello@datahub.io";
const SINCE = "2015-01-01";

for (const d of [CACHE, ARCHIVE, EXTRACTS]) mkdirSync(d, { recursive: true });

let last = 0;
async function get(url, cacheName) {
  const path = cacheName && join(CACHE, cacheName);
  if (path && existsSync(path)) return readFileSync(path);
  const wait = last + 250 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  for (let attempt = 1; ; attempt++) {
    last = Date.now();
    const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Encoding": "gzip, deflate" } });
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (path) writeFileSync(path, buf);
      return buf;
    }
    if (attempt >= 3 || res.status === 404) throw new Error(`${url}: HTTP ${res.status}`);
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

const sha = (buf) => createHash("sha256").update(buf).digest("hex");

// 1. The filing list (always fetched fresh).
const subsUrl = `https://data.sec.gov/submissions/CIK${CIK.padStart(10, "0")}.json`;
const subs = JSON.parse(await get(subsUrl));
const pages = [subs.filings.recent];
for (const f of subs.filings.files) pages.push(JSON.parse(await get(`https://data.sec.gov/submissions/${f.name}`)));
const filings = [];
for (const r of pages) r.form.forEach((_, i) => filings.push(Object.fromEntries(Object.keys(r).map((k) => [k, r[k][i]]))));

const isRelease = (date) => /-(01|04|07|10)-(0[1-9]|10)$/.test(date);
const eightKs = filings.filter((f) => f.form === "8-K" && f.filingDate >= SINCE && f.items.split(",").includes("2.02"));
const periodic = filings.filter((f) => (f.form === "10-Q" || f.form === "10-K") && f.filingDate >= SINCE);

// Patterns that pick the passages the build parses (the build applies them again).
const DECK = /(Model S\/X|Model 3\/Y|Model 3|Other models|Total) (production|deliveries)(?:\(\d\))?((?: -?[\d,]+(?= ))+)/g;
const YTD = /(?:In|For) (?:the (?:first half) of )?\d{4}, we (?:have )?produced (?:approximately )?[\d,]+ (?:consumer )?vehicles and delivered (?:approximately )?[\d,]+ (?:consumer )?vehicles(?: through the (?:first|second|third) quarter)?/g;
const LETTER = /deliver|produc|manufactur/i;
const QPROD = /(?:In the (?:first|second|third|fourth) quarter of \d{4}, we produced (?:approximately )?[\d,]+ vehicles|produced (?:approximately )?[\d,]+ vehicles in the (?:first|second|third|fourth) quarter of \d{4})/g;

const manifest = [];
const retrieved = new Date().toISOString().slice(0, 10);
const keep = new Set();

async function exhibit(acc, primary) {
  const idx = JSON.parse(await get(`https://www.sec.gov/Archives/edgar/data/${CIK}/${accNoDash(acc)}/index.json`, `${acc}.index.json`));
  // the exhibit is the HTML document that is not the 8-K itself, an index page or an XBRL R page
  const names = idx.directory.item.map((i) => i.name).filter((n) => /\.html?$/i.test(n) && n !== primary && !/index|^R\d+\.htm$/i.test(n));
  return names.find((n) => /99/.test(n)) ?? (names.length === 1 ? names[0] : undefined);
}

for (const f of eightKs.sort((a, b) => a.filingDate.localeCompare(b.filingDate))) {
  const acc = f.accessionNumber;
  const doc = await exhibit(acc, f.primaryDocument);
  const kind = isRelease(f.filingDate) ? "release" : "deck";
  if (!doc) {
    manifest.push({ accession: acc, form: f.form, kind, filed: f.filingDate, report_date: "", document: "", url: "", bytes: "", sha256: "", extract: "", note: "no exhibit 99.1 found" });
    continue;
  }
  const url = docUrl(acc, doc);
  const buf = await get(url, `${acc}.htm`);
  const html = buf.toString("utf8");
  let extract = "";
  if (kind === "release") {
    const text = flatText(html).trim();
    if (/deliver/i.test(text)) {
      const ts = tables(html).filter((t) => t.length);
      extract = `TEXT\n${text}\n` + ts.map((t, i) => `TABLE ${i + 1}\n` + t.map((r) => r.join("\t")).join("\n") + "\n").join("");
    }
  } else {
    const text = flatText(html);
    const rows = [...text.matchAll(DECK)].map((m) => m[0]);
    if (rows.length) extract = rows.join("\n") + "\n";
    else if (f.filingDate < "2019-01-01") {
      // shareholder letters before 2019 state the final quarterly figures in prose (or a metrics table):
      // keep each sentence that gives a vehicle count with a production or delivery word
      const lines = text.split(/(?<=[.!?•])\s+/).map((l) => l.trim()).filter((l) => LETTER.test(l) && /\d{1,3},\d{3}/.test(l));
      if (lines.length) extract = "LETTER\n" + lines.join("\n") + "\n";
    }
  }
  const name = extract ? `extracts/${acc}.txt` : "";
  if (extract) { writeFileSync(join(ARCHIVE, name), extract); keep.add(`${acc}.txt`); }
  manifest.push({ accession: acc, form: f.form, kind, filed: f.filingDate, report_date: f.reportDate, document: doc, url, bytes: buf.length, sha256: sha(buf), extract: name, note: extract ? (extract.startsWith("LETTER") ? "shareholder letter sentences" : "") : kind === "release" ? "no deliveries text" : "no text operational summary (image or absent)" });
  console.log(f.filingDate, acc, kind, doc, extract ? "extract" : "-");
}

for (const f of periodic.sort((a, b) => a.filingDate.localeCompare(b.filingDate))) {
  const acc = f.accessionNumber;
  const url = docUrl(acc, f.primaryDocument);
  const buf = await get(url, `${acc}.htm`);
  const text = flatText(buf.toString("utf8"));
  const lines = [...[...text.matchAll(YTD)].map((m) => m[0]), ...[...text.matchAll(QPROD)].map((m) => m[0])];
  const name = lines.length ? `extracts/${acc}.txt` : "";
  if (name) { writeFileSync(join(ARCHIVE, name), lines.join("\n") + "\n"); keep.add(`${acc}.txt`); }
  manifest.push({ accession: acc, form: f.form, kind: "periodic", filed: f.filingDate, report_date: f.reportDate, document: f.primaryDocument, url, bytes: buf.length, sha256: sha(buf), extract: name, note: lines.length ? "" : "no production/deliveries sentence" });
  console.log(f.filingDate, acc, f.form, f.primaryDocument, lines.length);
}

// The SEC's website policy (licence statement). Optional: a failure keeps the archived copy.
const POLICY = "https://www.sec.gov/about/privacy-information";
try {
  const buf = await get(POLICY);
  if (!buf.toString("utf8").includes("is considered public information")) throw new Error("statement not found");
  mkdirSync(join(ARCHIVE, "pages"), { recursive: true });
  writeFileSync(join(ARCHIVE, "pages", "sec-privacy-information.html"), buf);
  console.log(`pages/sec-privacy-information.html  ${buf.length} bytes  sha256 ${sha(buf)}`);
} catch (e) {
  console.warn(`SEC website policy page not refreshed (${e.message}); keeping the archived copy`);
}

for (const n of readdirSync(EXTRACTS)) if (!keep.has(n)) rmSync(join(EXTRACTS, n));
manifest.sort((a, b) => a.filed.localeCompare(b.filed) || a.accession.localeCompare(b.accession));
writeFileSync(join(ARCHIVE, "filings.csv"), toCsv(manifest));
writeFileSync(join(ARCHIVE, "sources.json"), JSON.stringify({ retrieved, user_agent: UA, submissions: subsUrl, filings: manifest.length, extracts: keep.size }, null, 2) + "\n");
console.log(`${manifest.length} filings, ${keep.size} extracts`);
