# Provenance

Retrieved 2026-11-29 by `scripts/fetch.mjs` from SEC EDGAR, with 250 ms between requests (at most 4 a second; SEC's limit is 10). Publisher of the filings: Tesla, Inc. (CIK 0001318605), filed with the US Securities and Exchange Commission.

## User-Agent

SEC requires a User-Agent that names a contact email and returns HTTP 403 to the DataHub house User-Agent (`datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)`; checked on 29 November 2026 against a filing index on www.sec.gov). EDGAR requests therefore send `DataHub Research hello@datahub.io`, the User-Agent approved for SEC by Rufus Pollock on 20 November 2026 (Factory `docs/reports/2026-11-20-statista-research.md`). No personal name or email is sent.

## What was fetched

1. The filing list: https://data.sec.gov/submissions/CIK0001318605.json and the older page it links (`CIK0001318605-submissions-001.json`).
2. Every 8-K with item 2.02 filed since 1 January 2015 (98 filings): the filing index (`index.json`) and its exhibit 99.1. Those filed in the first ten days of January, April, July or October are taken as production and deliveries releases (`kind` = release); the rest are earnings filings whose exhibit is the quarterly update deck or shareholder letter (`kind` = deck). One "release" (1 October 2018, accession 0001564590-18-023716) is not a deliveries release and gives no figures; the Q3 2018 release is the next day's filing.
3. Every 10-Q and 10-K filed since 1 January 2015 (48 filings): the primary document (`kind` = periodic).

`filings.csv` lists all 146 filings: accession, form, kind, filing date, report date, document name, URL, byte size and sha256 of the document as downloaded, the extract file (if any), and a note where nothing was extracted. The raw documents (about 180 MB) are not kept; they are cached in `cache/` (git-ignored) and can be fetched again from the URLs, and the sha256 shows whether a document has changed.

## Extracts (`extracts/<accession>.txt`)

What the build reads from each document:

- **Releases** (48 with deliveries text): the whole release as one line of text (tags removed, entities decoded, whitespace collapsed) after `TEXT`, then each HTML table after `TABLE n`, one row per line, cells separated by tabs.
- **Decks** (21 with a text operational summary): each operational-summary row, for example `Total deliveries(1) 497,099 418,227 358,023 480,126 486,532` (Q3 2025 to Q3 2026, from the Q3 2026 deck). The 28 other decks and shareholder letters (2015 to Q4 2018 and Q4 2020 to Q1 2023) have no such text row: their summary is an image or absent.
- **Shareholder letters before 2019** (16 with matching text, filed February 2015 to October 2018): after `LETTER`, each sentence of the letter (one per line) that names a vehicle count (a number with a thousands comma) and a production or delivery word. These hold the final quarterly counts the letters state in prose, for example "Our final Q3 delivery count was 24,821".
- **10-Q / 10-K** (26 with a matching sentence): each sentence giving vehicles produced and delivered in the year to date, or production in a quarter.

`prose-extract.csv` holds the 80 figures from the releases of Q1 2015 to Q1 2019, which are prose rather than tables, each with its verbatim quote. It was made for the earlier version of this dataset (datasets/sec-filings, 21 November 2026, where every quote was checked against the filing text and a sample of 16 rows was checked independently) and is carried over unchanged. `scripts/build.mjs` checks on every run that each quote is in the release text and contains the figure.

`letter-extract.csv` holds the 22 figures taken from the shareholder letters of Q1 2015 to Q4 2017 (production totals for Q1 to Q3 2015, delivery totals for every quarter of 2015 to 2017, and the exact model-group deliveries the letters give), each with its verbatim quote, added on 29 November 2026 after an independent fact check found the exact counts in the cached letters. `scripts/build.mjs` checks on every run that each quote is one of the letter's extracted sentences and contains the figure.

`sources.json` records the retrieval date, User-Agent and counts.

## Licence

`pages/sec-privacy-information.html` is the SEC's "Privacy and Information Handling" page, https://www.sec.gov/about/privacy-information (sha256 `db549fd9d5146d1ae57e993a9af90199a0f41414754611117e8deea722485ca7`). Its section "Website Dissemination" says (quoted verbatim):

> Information presented on sec.gov is considered public information and may be copied or further distributed by users of the web site without the SEC’s permission. Please consider appropriate citation to the SEC as the source.

The filings are Tesla's documents, made public through EDGAR. The dataset takes from them only counts of vehicles produced and delivered, which are facts and not protected by US copyright, plus short quotations in the `evidence` column that show where each figure comes from. On that basis the data are labelled public domain (`other-pd`), with the SEC and Tesla's filings cited as the source. The CSVs are DataHub's compilation, not an official Tesla or SEC product.
