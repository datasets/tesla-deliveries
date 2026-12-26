Tesla's yearly deliveries peaked at 1.8 million in 2023 and fell to 1.6 million in 2025. Tesla quarterly production and deliveries, total and by model group, from Q1 2015 to Q3 2026. Latest extracted figures and first-reported values are kept alongside SEC filing references. Updated quarterly.

## Coverage and sources

How many vehicles Tesla reports building and delivering each quarter, total and by model group, from Q1 2015 to Q3 2026, taken from Tesla's own filings with the US Securities and Exchange Commission (SEC). Each figure is the latest exact one extracted from Tesla's filings, with the first-reported (often rounded) release figure kept alongside, and every row cites the filing's accession number and a link to the document on EDGAR. In Q3 2026 Tesla delivered 486,532 vehicles and produced 464,391.

## What stands out

Tesla delivered 1,742,908 vehicles in the four quarters to September 2026 (Q4 2025 to Q3 2026), 3.6% (65,673 vehicles) fewer than in its best four quarters, calendar 2023, when it delivered 1,808,581. The four-quarter total fell to 1,636,129 in calendar 2025 and has recovered since; deliveries in the first three quarters of 2026 (1,324,681) were 8.8% above the same quarters of 2025 (1,217,902). The biggest single quarter in the data is Q3 2025, with 497,099 deliveries; Q3 2026 (486,532) is the third biggest, after Q4 2024 (495,570).

## Stories from this data

- [Electric car sales grew 20% in 2025. Tesla's deliveries fell 8.6%](https://datahub.io/blog/ev-market-vs-tesla): The IEA counts more than 20 million electric cars sold in 2025, up 20%. Tesla delivered 1.64 million, its second yearly fall. Its 2026 deliveries to September are 8.8% up, level with 2023, but third-quarter deliveries fell 2.1%.

## Data

- [`data/tesla-quarterly.csv`](data/tesla-quarterly.csv): one row per quarter, measure (`production` or `deliveries`) and model group (`Total` plus the groups Tesla reported), 280 rows. `value` is the exact figure if Tesla later published one, otherwise the release figure with `approximate` = true. `first_reported_value` and its filing (`first_reported_accession`, `first_reported_url`, `first_reported_filed`) give the figure as first announced. `source`, `accession`, `filing_url`, `filed` and `evidence` say where `value` comes from.
- [`data/tesla-all-reported.csv`](data/tesla-all-reported.csv): audit file with every production and delivery figure found in every filing used (887 figures from 99 filings), including where each one is in the filing. The same quarter appears once for each filing that reports it.

Deliveries per year (sum of the quarterly `Total` rows):

| Year | Deliveries | Note |
|---|---|---|
| 2015 | 50,658 | Sum of later quarterly shareholder-letter figures; the preliminary quarterly releases sum to 50,517 and the Q4 release reports 50,580 for the year. |
| 2016 | 76,285 | Sum of later quarterly shareholder-letter figures; preliminary quarterly releases sum to 75,890. |
| 2017 | 103,181 | Sum of quarterly shareholder-letter figures; the 10-K's model-group figures sum to 103,184, a three-vehicle difference. |
| 2018 | 245,506 | Exact (sum of the Model S/X and Model 3 figures in the early-2019 decks); matches the 2018 10-K |
| 2019 | 367,656 | Exact |
| 2020 | 499,647 | Exact |
| 2021 | 936,222 | Exact |
| 2022 | 1,313,851 | Exact |
| 2023 | 1,808,581 | Exact |
| 2024 | 1,789,226 | Exact. The 10-K gives "approximately 1,789,000". |
| 2025 | 1,636,129 | Exact |
| 2026 (Q1 to Q3) | 1,324,681 | Exact |

Production and delivery totals cover Q1 2015 to Q3 2026.

## How it is built

Three kinds of Tesla filing on EDGAR (CIK 0001318605):

1. **Production and deliveries releases** (8-K exhibit 99.1, filed in the first days of each quarter). From Q2 2019 these have a table, which is parsed directly. Earlier releases are prose: each figure was extracted with its verbatim quote (`archive/prose-extract.csv`), and every build checks that the quote is in the release text and contains the figure.
2. **Quarterly update decks** (8-K exhibit 99.1 with each earnings release). Where the deck's operational summary is text rather than an image, it gives exact figures for the last five quarters (three in the Q1 and Q2 2019 decks). Text summaries exist for the decks of Q1 2019 to Q3 2020 and from Q2 2023. Before that, the shareholder letters of 2015 to 2017 state the final quarter's counts in prose ("Our final Q3 delivery count was 24,821") or a key-metrics table: each figure is listed with its verbatim quote in `archive/letter-extract.csv`, and every build checks that the quote is one of the letter's extracted sentences and contains the figure.
3. **10-Q and 10-K** reports: exact year-to-date totals ("In 2021, we have produced 386,759 vehicles and delivered 386,181 vehicles through the second quarter"), differenced into quarters, from mid-2020 to 2023. From 2024 the reports give rounded ("approximately") totals, which are not used. Quarterly production stated in the 2015-2016 reports ("In the first quarter of 2016, we produced 15,510 vehicles") is also used.

Each quarterly row takes the latest exact figure from (2) or (3) and otherwise the release figure. Where more than one exact source covers the same quarter, measure and model group, they agree in every case; the build stops if they do not. `scripts/fetch.mjs` downloads the filings from EDGAR and keeps the text the figures come from in `archive/` (with each document's sha256 in `archive/filings.csv`); `scripts/build.mjs` rebuilds both CSVs from `archive/`.

## Caveats

- **Preliminary and rounded figures.** Before 2022 Tesla's releases gave preliminary delivery counts, mostly rounded to the nearest 10 or 50 ("Final numbers could vary by up to 0.5% or more"). Where an exact figure was later published, it replaces the release figure: Q2 2019 deliveries were 95,200 in the release and 95,356 in the update deck. Delivery totals for 2015 to 2017 come from the shareholder letters, which give the final count for the quarter just ended (Q3 2016: 24,821, against 24,500 in the release); the release figures stay in `first_reported_value`. The 2017 quarterly letters sum to 103,181 deliveries, three fewer than the 2017 10-K's model-group figures (101,420 Model S/X and 1,764 Model 3, 103,184); the difference is left as filed. "Just over 25,000" and "just over 22,000" (the Q1 and Q2 2017 releases) are lower bounds, kept as first-reported values.
- **2018 delivery totals are derived.** Each is the sum of exact Model S/X and Model 3 deliveries (`source` = "sum of model groups (derived)"). Production totals come directly from releases. Annual totals match the 2018 10-K: 245,506 delivered and 254,530 produced.
- **Model groups change and overlap, so do not sum the non-Total rows.** Model S and Model X are reported separately from Q4 2015 to 2018, and as Model S/X from 2018 to Q3 2023; Model 3 from Q3 2017 to 2019; Model 3/Y from Q1 2019 (the Q1 2020 deck relabels Q1 2019 as "Model 3/Y" although Model Y deliveries had not started); Other Models from Q4 2022 (the Q4 2023 deck relabels the Q4 2022 to Q3 2023 Model S/X figures as "Other models"). The filings do not say which models Other Models includes. Use `Total` for a consistent series.
- From Q4 2020 to Q4 2021, delivery totals are exact, derived from consecutive year-to-date disclosures, while model-group delivery counts remain preliminary and do not sum to those totals. Most Model S and Model X delivery rows from Q4 2015 to 2018 are also preliminary release counts (`approximate` = true); the shareholder letters give exact ones only for Q4 2015 Model X and Q2 and Q3 2016.
- **The counts are not everything Tesla builds.** Its release of 2 October 2026 says: "Vehicle production and delivery numbers represent passenger vehicles sold to customers." It does not say how many other vehicles are left out, or whether earlier quarters were counted the same way.
- **Deliveries are not sales or registrations.** Tesla counts a car as delivered once it is transferred to the customer and the paperwork is complete; deliveries include vehicles subject to operating-lease accounting.
- Tesla's fiscal year is the calendar year.

## Earlier version

This dataset was first published as [datahub.io/datapressr/tesla-production-deliveries](https://datahub.io/datapressr/tesla-production-deliveries) (built in a research repository on 21 November 2026). This is its maintained home: the same method, rebuilt so that it refetches from EDGAR on a schedule. It differs from the earlier version in two ways: 12 rows for Q2 and Q3 2023 now cite the Q2 and Q3 2024 update decks, which give the same figures; and the 2015-2017 shareholder letters, which the earlier version did not use, replace 19 preliminary release counts with exact figures and add production totals for Q1 to Q3 2015. Every other value is the same. A separately built dataset, [datahub.io/datapressr/tesla-quarterly-deliveries](https://datahub.io/datapressr/tesla-quarterly-deliveries), gives the release figures from Q2 2019; its 173 figures matched the release figures here exactly when compared on 21 November 2026.

## Source and licence

Tesla, Inc. filings on SEC EDGAR (CIK 0001318605): https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=0001318605. Filings found through the EDGAR submissions API, https://data.sec.gov/submissions/CIK0001318605.json. Retrieved 29 November 2026.

Licence: public domain factual vehicle counts (`other-pd`). Source: Tesla, Inc., via SEC EDGAR. Short quotations provide provenance; this label does not assert that Tesla's complete filings or press releases are public domain. Counts of vehicles are facts, which US copyright does not protect. The SEC says: "Information presented on sec.gov is considered public information and may be copied or further distributed by users of the web site without the SEC's permission. Please consider appropriate citation to the SEC as the source." (https://www.sec.gov/about/privacy-information). The `evidence` column quotes short passages of Tesla's filings to show where each figure comes from. Source: Tesla, Inc. filings with the US Securities and Exchange Commission.

This dataset is updated quarterly: a scheduled job refetches Tesla's filings from EDGAR early and late in the first month of each quarter (after the production and deliveries release and after the update deck) and commits when the data change.
