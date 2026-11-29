// Shared helpers for fetch.mjs and build.mjs (no dependencies; Node 18+).

export const CIK = "1318605";

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…", bull: "•", middot: "·", reg: "®", trade: "™", copy: "©" };

export function unescape(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

const clean = (s) => unescape(s).replace(/ /g, " ").replace(/\s+/g, " ").trim();

// Whole document as one line of text: tags become spaces, whitespace collapsed.
export function flatText(html) {
  const t = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ");
  return unescape(t).replace(/ /g, " ").replace(/\s+/g, " ");
}

// HTML tables as arrays of rows of non-empty cell texts.
export function tables(html) {
  const out = [];
  for (const [, body] of html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)) {
    const rows = [];
    for (const [, tr] of body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...tr.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)]
        .map(([, c]) => clean(c.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "")))
        .filter(Boolean);
      if (cells.length) rows.push(cells);
    }
    out.push(rows);
  }
  return out;
}

export const accNoDash = (acc) => acc.replace(/-/g, "");
export const docUrl = (acc, doc) => `https://www.sec.gov/Archives/edgar/data/${CIK}/${accNoDash(acc)}/${doc}`;

// Minimal CSV reader/writer (RFC 4180 quoting).
export function parseCsv(text) {
  const rows = [];
  let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n") { row.push(f.replace(/\r$/, "")); rows.push(row); row = []; f = ""; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((k, i) => [k, r[i] ?? ""])));
}

export function toCsv(rows, cols = Object.keys(rows[0])) {
  const cell = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n") + "\n";
}
