How many cars Tesla builds and delivers each quarter, total and by model group, from Q1 2015 to Q3 2026, taken from Tesla's own filings with the US Securities and Exchange Commission (SEC). Each figure is the exact one where Tesla later published it, with the first-reported (often rounded) release figure kept alongside, and every row cites the filing's accession number and a link to the document on EDGAR. In Q3 2026 Tesla delivered 486,532 vehicles and produced 464,391.

## What stands out

Tesla delivered 1,742,908 vehicles in the four quarters to September 2026 (Q4 2025 to Q3 2026), 3.6% (65,673 vehicles) fewer than in its best four quarters, calendar 2023, when it delivered 1,808,581. The four-quarter total fell to 1,636,129 in calendar 2025 and has recovered since; deliveries in the first three quarters of 2026 (1,324,681) were 8.8% above the same quarters of 2025 (1,217,902). The biggest single quarter in the data is Q3 2025, with 497,099 deliveries; Q3 2026 (486,532) is the third biggest, after Q4 2024 (495,570).

## Data

- [`data/tesla-quarterly.csv`](data/tesla-quarterly.csv): one row per quarter, measure (`production` or `deliveries`) and model group (`Total` plus the groups Tesla reported), 277 rows. `value` is the exact figure if Tesla later published one, otherwise the release figure with `approximate` = true. `first_reported_value` and its filing (`first_reported_accession`, `first_reported_url`, `first_reported_filed`) give the figure as first announced. `source`, `accession`, `filing_url`, `filed` and `evidence` say where `value` comes from.
- [`data/tesla-all-reported.csv`](data/tesla-all-reported.csv): audit file with every production and delivery figure found in every filing used (865 figures from 87 filings), including where each one is in the filing. The same quarter appears once for each filing that reports it.

Deliveries per year (sum of the quarterly `Total` rows):

| Year | Deliveries | Note |
|---|---|---|
| 2015 | 50,517 | Preliminary release counts. The Q4 release gives 50,580 for the full year. |
| 2016 | 75,890 | Preliminary release counts |
| 2017 | 103,020 | Preliminary release counts. The 2017 10-K gives 103,184. |
| 2018 | 245,506 | Exact (sum of the Model S/X and Model 3 figures in the early-2019 decks); matches the 2018 10-K |
| 2019 | 367,656 | Exact |
| 2020 | 499,647 | Exact |
| 2021 | 936,222 | Exact |
| 2022 | 1,313,851 | Exact |
| 2023 | 1,808,581 | Exact |
| 2024 | 1,789,226 | Exact. The 10-K gives "approximately 1,789,000". |
| 2025 | 1,636,129 | Exact |
| 2026 (Q1 to Q3) | 1,324,681 | Exact |

Production totals start in Q4 2015; earlier releases give no production total.

## How it is built

Three kinds of Tesla filing on EDGAR (CIK 0001318605):

1. **Production and deliveries releases** (8-K exhibit 99.1, filed in the first days of each quarter). From Q2 2019 these have a table, which is parsed directly. Earlier releases are prose: each figure was extracted with its verbatim quote (`archive/prose-extract.csv`), and every build checks that the quote is in the release text and contains the figure.
2. **Quarterly update decks** (8-K exhibit 99.1 with each earnings release). Where the deck's operational summary is text rather than an image, it gives exact figures for the last five quarters (three in the Q1 2019 deck). Text summaries exist for the decks of Q1 2019 to Q3 2020 and from Q2 2023.
3. **10-Q and 10-K** reports: exact year-to-date totals ("In 2021, we have produced 386,759 vehicles and delivered 386,181 vehicles through the second quarter"), differenced into quarters, from mid-2020 to 2023. From 2024 the reports give rounded ("approximately") totals, which are not used. Quarterly production stated in the 2015-2016 reports ("In the first quarter of 2016, we produced 15,510 vehicles") is also used.

Each quarterly row takes the latest exact figure from (2) or (3) and otherwise the release figure. Where more than one exact source covers the same quarter, measure and model group, they agree in every case; the build stops if they do not. `scripts/fetch.mjs` downloads the filings from EDGAR and keeps the text the figures come from in `archive/` (with each document's sha256 in `archive/filings.csv`); `scripts/build.mjs` rebuilds both CSVs from `archive/`.

## Caveats

- **Preliminary and rounded figures.** Before 2022 Tesla's releases gave preliminary delivery counts, mostly rounded to the nearest 10 or 50 ("Final numbers could vary by up to 0.5% or more"). Where an exact figure was later published, it replaces the release figure: Q2 2019 deliveries were 95,200 in the release and 95,356 in the update deck. **Delivery figures for 2015 to 2017 remain preliminary** (`approximate` = true), because no filing gives exact quarterly figures for those years; their annual sums are a little below the 10-K totals. "Just over 25,000" and "just over 22,000" (Q1 and Q2 2017) are lower bounds, kept verbatim in `evidence`.
- **2018 totals are derived.** The early-2019 decks give exact Model S/X and Model 3 figures but no total, so each 2018 total is their sum (`source` = "sum of model groups (derived)"). The four quarters add up exactly to the 2018 10-K (245,506 delivered, 254,530 produced).
- **Model groups change and overlap, so do not sum the non-Total rows.** Model S and Model X are reported separately from Q4 2015 to 2018, and as Model S/X from 2018 to Q3 2023; Model 3 from Q3 2017 to 2019; Model 3/Y from Q1 2019 (the Q1 2020 deck relabels Q1 2019 as "Model 3/Y" although Model Y deliveries had not started); Other Models from Q4 2022 (the Q4 2023 deck relabels the Q4 2022 to Q3 2023 Model S/X figures as "Other models"). The filings do not say which models Other Models includes. Use `Total` for a consistent series.
- From Q4 2020 to Q4 2021 the totals are exact (from 10-Q year-to-date figures) but the model-group rows are rounded release figures, so they do not add up to the total.
- **Deliveries are not sales or registrations.** Tesla counts a car as delivered once it is transferred to the customer and the paperwork is complete; deliveries include vehicles subject to operating-lease accounting.
- Tesla's fiscal year is the calendar year.

## Earlier version

This dataset was first published as [datahub.io/datapressr/tesla-production-deliveries](https://datahub.io/datapressr/tesla-production-deliveries) (built in a research repository on 21 November 2026). This is its maintained home: the same method, rebuilt so that it refetches from EDGAR on a schedule. Every value in the earlier version is the same here; 12 rows for Q2 and Q3 2023 now cite the Q2 and Q3 2024 update decks, which give the same figures. A separately built dataset, [datahub.io/datapressr/tesla-quarterly-deliveries](https://datahub.io/datapressr/tesla-quarterly-deliveries), gives the release figures from Q2 2019; its 173 figures matched the release figures here exactly when compared on 21 November 2026.

## Source and licence

Tesla, Inc. filings on SEC EDGAR (CIK 0001318605): https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=0001318605. Filings found through the EDGAR submissions API, https://data.sec.gov/submissions/CIK0001318605.json. Retrieved 29 November 2026.

Licence: public domain (`other-pd`). The data are counts of vehicles, which are facts that US copyright does not protect, taken from public filings. The SEC says: "Information presented on sec.gov is considered public information and may be copied or further distributed by users of the web site without the SEC's permission. Please consider appropriate citation to the SEC as the source." (https://www.sec.gov/about/privacy-information). The `evidence` column quotes short passages of Tesla's filings to show where each figure comes from. Source: Tesla, Inc. filings with the US Securities and Exchange Commission.

This dataset is updated quarterly: a scheduled job refetches Tesla's filings from EDGAR early and late in the first month of each quarter (after the production and deliveries release and after the update deck) and commits when the data change.
