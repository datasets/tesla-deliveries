// Build data/tesla-quarterly.csv and data/tesla-all-reported.csv from archive/.
//   node scripts/build.mjs        (no dependencies; Node 18+; run scripts/fetch.mjs first to refresh archive/)
//
// Inputs (all written by fetch.mjs except prose-extract.csv):
//   archive/filings.csv           every filing looked at: accession, kind, filing date, document URL, sha256
//   archive/extracts/<acc>.txt    the text the figures come from
//   archive/prose-extract.csv     figures from the releases before Q2 2019, which are prose, not tables:
//                                 one row per figure with its verbatim quote (checked against the release
//                                 text on every build)
//
// Three kinds of source, as in Tesla's filings:
//   1. Production and deliveries releases (8-K exhibit 99.1, first days of each quarter): from Q2 2019
//      a table, parsed here; before that, prose-extract.csv. Delivery counts before 2022 are preliminary
//      and mostly rounded, so they are flagged approximate.
//   2. Quarterly update decks (8-K exhibit 99.1 with the earnings): where the operational summary is
//      text, exact figures for the last five quarters (three in early 2019: current, prior, year-ago).
//      Before 2019 the shareholder letters state the final quarter's counts in prose instead:
//      archive/letter-extract.csv, one row per figure with its verbatim quote (checked on every build).
//   3. 10-Q/10-K: exact year-to-date totals ("we have produced X vehicles and delivered Y vehicles
//      through the second quarter"), differenced into quarters; and quarterly production stated in
//      2015-2016 text. Approximate ("approximately") year-to-date figures are skipped.
// Each quarterly row takes the latest exact figure from (2) or (3), else the release figure, and keeps
// the first-reported release figure alongside. Exact sources must agree; the build fails if they do not.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv, toCsv } from "./lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVE = join(ROOT, "archive");
const DATA = join(ROOT, "data");

const filings = parseCsv(readFileSync(join(ARCHIVE, "filings.csv"), "utf8"));
const byAcc = Object.fromEntries(filings.map((f) => [f.accession, f]));
const extract = (f) => readFileSync(join(ARCHIVE, f.extract), "utf8");

const prevQuarter = (date) => {
  const y = +date.slice(0, 4), q = Math.floor((+date.slice(5, 7) - 1) / 3);
  return q === 0 ? `${y - 1}Q4` : `${y}Q${q}`;
};
const shift = (quarter, n) => {
  const i = +quarter.slice(0, 4) * 4 + +quarter.slice(-1) - 1 + n;
  return `${Math.floor(i / 4)}Q${(i % 4) + 1}`;
};
const num = (s) => parseInt(s.replace(/,/g, ""), 10);
const fmt = (n) => n.toLocaleString("en-US");
// model-group names as Tesla's later filings write them; the verbatim wording stays in the evidence
const group = (name) => {
  const n = name.replace(/\(\d\)$/, "").trim();
  return { "Other models": "Other Models", "Model S and X": "Model S/X", "Model S and Model X": "Model S/X" }[n] ?? n;
};
// release delivery counts before 2022 are preliminary and mostly rounded
const preliminary = (quarter, measure) => quarter < "2022Q1" && measure === "deliveries";
const RELEASE = "production and deliveries release";

function row(f, quarter, measure, model_group, value, approximate, source, evidence) {
  return { quarter, measure, model_group, value, approximate, source, accession: f.accession, filing_url: f.url, filed: f.filed, evidence };
}

function releases() {
  const rows = [];
  for (const f of filings.filter((f) => f.kind === "release" && f.extract && f.filed >= "2019-07")) {
    const quarter = prevQuarter(f.filed);
    const tables = extract(f).split(/^TABLE \d+\n/m).slice(1).map((t) => t.trim().split("\n").map((l) => l.split("\t")));
    for (const t of tables) {
      const head = t.slice(0, 2).findIndex((r) => r[0] === "Production" && r[1] === "Deliveries");
      if (head < 0) continue; // Q4 releases put a "Q4 2020" caption row above the header
      for (const r of t.slice(head + 1)) {
        if (!/^(Model|Other|Total)/.test(r[0]) || r.length < 3) continue;
        for (const [measure, cell] of [["production", r[1]], ["deliveries", r[2]]]) {
          if (cell === "-" || cell === "—") continue;
          const rounded = preliminary(quarter, measure);
          rows.push(row(f, quarter, measure, group(r[0]), num(cell), rounded, RELEASE, "release table" + (rounded ? " (preliminary, rounded)" : "")));
        }
      }
      break; // the first table is the quarter; a second one, if any, is the full year
    }
  }
  return rows;
}

function prose() {
  const rows = [];
  for (const r of parseCsv(readFileSync(join(ARCHIVE, "prose-extract.csv"), "utf8"))) {
    const f = byAcc[r.accession];
    const text = extract(f).split("\n")[1];
    if (!text.includes(r.quote)) throw new Error(`quote not in release ${r.accession}: ${r.quote}`);
    if (!r.quote.includes(fmt(+r.value)) && !r.quote.includes(r.value)) throw new Error(`value ${r.value} not in quote: ${r.quote}`);
    rows.push(row(f, r.quarter, r.measure, r.model_group, +r.value, r.approximate === "true", RELEASE, r.quote));
  }
  return rows;
}

// Shareholder letters before 2019 give the final quarterly counts in prose ("Our final Q3 delivery
// count was 24,821"), worded differently each time, so the figures are listed in
// archive/letter-extract.csv with their verbatim quote; each quote must be one of the letter's
// extracted sentences and contain the figure. These are exact counts.
const LETTER = "shareholder letter";
function letters() {
  const rows = [];
  for (const r of parseCsv(readFileSync(join(ARCHIVE, "letter-extract.csv"), "utf8"))) {
    const f = byAcc[r.accession];
    if (!f || f.kind !== "deck" || !f.extract) throw new Error(`no letter extract for ${r.accession}`);
    const lines = extract(f).split("\n");
    if (lines[0] !== "LETTER" || !lines.some((l) => l.includes(r.quote))) throw new Error(`quote not in letter ${r.accession}: ${r.quote}`);
    if (!r.quote.includes(fmt(+r.value))) throw new Error(`value ${r.value} not in quote: ${r.quote}`);
    rows.push(row(f, r.quarter, r.measure, r.model_group, +r.value, false, LETTER, r.quote));
  }
  return rows;
}

const DECK = /(Model S\/X|Model 3\/Y|Model 3|Other models|Total) (production|deliveries)(?:\(\d\))?((?: -?[\d,]+(?= ))+)/;

function decks() {
  const rows = [];
  for (const f of filings.filter((f) => f.kind === "deck" && f.extract)) {
    const quarter = prevQuarter(f.filed);
    const seen = new Set();
    const text = extract(f);
    if (text.startsWith("LETTER\n")) continue; // shareholder-letter sentences: see letters()
    for (const line of text.trim().split("\n")) {
      const m = (line + " ").match(DECK);
      const key = `${m[1]}|${m[2]}`;
      if (seen.has(key)) continue;
      seen.add(key);
      let vals = m[3].trim().split(" ").map(num), qs;
      if (vals.length >= 5) { qs = [-4, -3, -2, -1, 0].map((k) => shift(quarter, k)); vals = vals.slice(0, 5); } // oldest first
      else if (vals.length >= 3) { qs = [quarter, shift(quarter, -1), shift(quarter, -4)]; vals = vals.slice(0, 3); } // newest first
      else continue;
      qs.forEach((q, i) => rows.push(row(f, q, m[2], group(m[1]), vals[i], false, "quarterly update deck", `operational summary row '${m[1]} ${m[2]}', ${qs.length} quarters`)));
    }
  }
  return rows;
}

const YTD = /(?:In|For) (?:the (first half) of )?(\d{4}), we (?:have )?produced (approximately )?([\d,]+) (?:consumer )?vehicles and delivered (approximately )?([\d,]+) (?:consumer )?vehicles(?: through the (first|second|third) quarter)?/;
const QPROD = /(?:In the (first|second|third|fourth) quarter of (\d{4}), we produced (approximately )?([\d,]+) vehicles|produced (approximately )?([\d,]+) vehicles in the (first|second|third|fourth) quarter of (\d{4}))/;
const ORD = { first: 1, second: 2, third: 3, fourth: 4 };
const periodic = () => filings.filter((f) => f.kind === "periodic" && f.extract).map((f) => [f, extract(f).trim().split("\n")]);

function ytd() {
  const found = new Map();
  for (const [f, lines] of periodic()) {
    const m = lines.map((l) => l.match(YTD)).find(Boolean); // the first statement in the filing
    if (!m || m[3] || m[5] || m[2] !== f.report_date.slice(0, 4)) continue; // absent, approximate or a prior year
    const n = { "03": 1, "06": 2, "09": 3, "12": 4 }[f.report_date.slice(5, 7)];
    found.set(`${m[2]}Q${n}`, { production: num(m[4]), deliveries: num(m[6]), f, quote: m[0] });
  }
  const rows = [];
  for (const [key, cur] of [...found].sort()) {
    const n = +key.slice(-1);
    const prior = n > 1 ? found.get(`${key.slice(0, 4)}Q${n - 1}`) : { production: 0, deliveries: 0 };
    if (!prior) continue;
    for (const measure of ["production", "deliveries"]) {
      let ev = `${cur.f.form} year-to-date: "${cur.quote}"`;
      if (n > 1) ev += ` minus ${prior.f.accession} ${fmt(prior[measure])}`;
      rows.push(row(cur.f, key, measure, "Total", cur[measure] - prior[measure], false, `${cur.f.form} year-to-date (derived)`, ev));
    }
  }
  return rows;
}

function quarterText() {
  const rows = new Map();
  for (const [f, lines] of periodic()) {
    for (const l of lines) {
      const m = l.match(QPROD);
      if (!m) continue;
      const q = m[1] ? `${m[2]}Q${ORD[m[1]]}` : `${m[8]}Q${ORD[m[7]]}`;
      const [approx, val] = m[1] ? [m[3], m[4]] : [m[5], m[6]];
      if (q.slice(0, 4) !== f.report_date.slice(0, 4)) continue; // prior-year comparisons
      const r = row(f, q, "production", "Total", num(val), Boolean(approx), `${f.form} text`, m[0]);
      rows.set(JSON.stringify(r), r);
    }
  }
  return [...rows.values()];
}

// Where a Total is only a preliminary release count but exact Model S/X and Model 3 figures exist
// (2018, from the early-2019 decks, which have no Total row), the Total is their sum. The four 2018
// quarters then sum exactly to the 2018 10-K (245,506 delivered, 254,530 produced).
function deriveTotals(out) {
  const idx = new Map(out.map((r) => [`${r.quarter}|${r.measure}|${r.model_group}`, r]));
  for (const r of out) {
    const sx = idx.get(`${r.quarter}|${r.measure}|Model S/X`), m3 = idx.get(`${r.quarter}|${r.measure}|Model 3`);
    if (r.model_group !== "Total" || !r.approximate || !sx || !m3 || sx.approximate || m3.approximate) continue;
    Object.assign(r, { value: sx.value + m3.value, approximate: false, source: "sum of model groups (derived)", accession: m3.accession, filing_url: m3.filing_url, filed: m3.filed, evidence: `Model S/X ${fmt(sx.value)} (${sx.accession}) + Model 3 ${fmt(m3.value)} (${m3.accession})` });
  }
  return out;
}

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const all = [...prose(), ...releases(), ...letters(), ...decks(), ...ytd(), ...quarterText()];
all.sort((a, b) => cmp(a.quarter, b.quarter) || cmp(a.measure, b.measure) || cmp(a.model_group, b.model_group) || cmp(a.filed, b.filed));

const keyOf = (r) => `${r.quarter}|${r.measure}|${r.model_group}`;
const groups = new Map();
for (const r of all) (groups.get(keyOf(r)) ?? groups.set(keyOf(r), []).get(keyOf(r))).push(r);

const out = [], mismatches = [];
for (const key of [...groups.keys()].sort(cmp)) {
  const rs = groups.get(key);
  const rel = rs.filter((r) => r.source === RELEASE);
  const exact = rs.filter((r) => !r.approximate && r.source !== RELEASE);
  if (new Set(exact.map((r) => r.value)).size > 1) mismatches.push([key, exact.map((r) => `${r.source} ${r.accession} ${r.value}`)]);
  const best = exact.at(-1) ?? rel.at(-1) ?? rs.at(-1);
  const first = rel[0] ?? rs[0];
  out.push({
    quarter: best.quarter, measure: best.measure, model_group: best.model_group, value: best.value, approximate: best.approximate,
    source: best.source, accession: best.accession, filing_url: best.filing_url, filed: best.filed,
    first_reported_value: first.value, first_reported_approximate: first.approximate,
    first_reported_accession: first.accession, first_reported_url: first.filing_url, first_reported_filed: first.filed,
    evidence: best.evidence,
  });
}
deriveTotals(out);

mkdirSync(DATA, { recursive: true });
writeFileSync(join(DATA, "tesla-all-reported.csv"), toCsv(all));
writeFileSync(join(DATA, "tesla-quarterly.csv"), toCsv(out));
console.log(`${all.length} reported figures, ${out.length} quarterly rows, ${mismatches.length} exact-source disagreements`);
for (const [k, v] of mismatches) console.log("  DISAGREE", k, v);
if (mismatches.length) process.exit(1);
