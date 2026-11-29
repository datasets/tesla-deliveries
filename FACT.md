# Fact check: tesla-deliveries

Claim (README "What stands out"): Tesla delivered 1,742,908 vehicles in the four quarters to September 2026 (Q4 2025 to Q3 2026), 3.6% (65,673) fewer than in its best four quarters, calendar 2023 (1,808,581). The four-quarter total fell to 1,636,129 in calendar 2025 and has recovered since; deliveries in Q1-Q3 2026 (1,324,681) were 8.8% above Q1-Q3 2025 (1,217,902). The biggest quarter is Q3 2025 (497,099); Q3 2026 (486,532) is third, after Q4 2024 (495,570). The lead paragraph also gives Q3 2026 production, 464,391.

"Best four quarters" is the maximum over every run of four consecutive quarters, Q1 2015 to Q3 2026 (44 windows). Every `Total` row is exact (`approximate` = false), including 2015-2017, whose deliveries now come from the shareholder letters (22 `shareholder letter` rows; the release figures stay in `first_reported_value`). The 31 approximate rows are all model-group delivery rows: Model S and Model X in Q4 2015 to 2018 (except Q2 and Q3 2016), and Model S/X and Model 3/Y in Q4 2020 to Q4 2021.

Other numbers in README and PACK that the command reproduces: 280 quarterly rows; 887 audit figures from 99 filings; production and delivery totals for all 47 quarters Q1 2015 to Q3 2026; Q2 2019 deliveries 95,356 (first reported 95,200); the annual delivery sums, and the first-reported (release) sums for 2015-2017 (50,517, 75,890, 103,020). The four-quarter total dipped from 1,753,475 (to Q2 2026) to 1,742,908 (to Q3 2026).

Columns used (comma split is safe for columns 1-10 of `tesla-quarterly.csv` and 1-9 of `tesla-all-reported.csv`; only `evidence`, the last column, contains commas): 1 quarter, 2 measure, 3 model_group, 4 value, 5 approximate, 6 source, 10 first_reported_value; in the audit file, 7 accession.

Recompute (run in the dataset root):

```sh
node -e 'const fs=require("fs");const rd=f=>fs.readFileSync(f,"utf8").trim().split("\n").slice(1).map(l=>l.split(","));const L=rd("data/tesla-quarterly.csv"),A=rd("data/tesla-all-reported.csv");const tot=m=>L.filter(r=>r[1]==m&&r[2]=="Total").map(r=>[r[0],+r[3],r[4]]);const D=tot("deliveries"),P=tot("production");const roll=D.slice(3).map((r,i)=>[D[i][0]+"-"+r[0],D.slice(i,i+4).reduce((s,x)=>s+x[1],0)]);const peak=roll.reduce((a,b)=>b[1]>a[1]?b:a),last=roll.at(-1),low=roll.filter(r=>r[0]>peak[0]).reduce((a,b)=>b[1]<a[1]?b:a);const ytd=y=>D.filter(r=>r[0].startsWith(y)&&r[0]<=y+"Q3").reduce((s,r)=>s+r[1],0);const yr={};for(const [q,v] of D)yr[q.slice(0,4)]=(yr[q.slice(0,4)]||0)+v;const ap=L.filter(r=>r[4]=="true");const span=rs=>rs[0][0]+".."+rs.at(-1)[0];console.log({rows:L.length,auditFigures:A.length,auditFilings:new Set(A.map(r=>r[6])).size,deliveriesTotals:[D.length,span(D)],productionTotals:[P.length,span(P)],approxRows:ap.length,approxTotalRows:ap.filter(r=>r[2]=="Total").length,approxGroups:[...new Set(ap.map(r=>r[0].slice(0,4)+" "+r[2]))].join("; "),letterRows:L.filter(r=>r[5]=="shareholder letter").length,latestQuarter:D.at(-1),latestProduction:P.at(-1),peak4q:peak,windows:roll.length,latest4q:last,prev4q:roll.at(-2),diff:last[1]-peak[1],pct:(100*(last[1]/peak[1]-1)).toFixed(1),low4qAfterPeak:low,ytd2026:ytd("2026"),ytd2025:ytd("2025"),ytdPct:(100*(ytd("2026")/ytd("2025")-1)).toFixed(1),topQuarters:[...D].sort((a,b)=>b[1]-a[1]).slice(0,3),firstReportedQ3_2026:L.find(r=>r[0]=="2026Q3"&&r[1]=="deliveries"&&r[2]=="Total")[9],q2_2019:L.filter(r=>r[0]=="2019Q2"&&r[1]=="deliveries"&&r[2]=="Total").map(r=>[r[3],r[9]])[0],firstReportedSum:Object.fromEntries(["2015","2016","2017"].map(y=>[y,L.filter(r=>r[0].startsWith(y)&&r[1]=="deliveries"&&r[2]=="Total").reduce((s,r)=>s+ +r[9],0)])),annual:yr})'
```

Output:

```
{
  rows: 280,
  auditFigures: 887,
  auditFilings: 99,
  deliveriesTotals: [ 47, '2015Q1..2026Q3' ],
  productionTotals: [ 47, '2015Q1..2026Q3' ],
  approxRows: 31,
  approxTotalRows: 0,
  approxGroups: '2015 Model S; 2016 Model S; 2016 Model X; 2017 Model S; 2017 Model X; 2018 Model S; 2018 Model X; 2020 Model 3/Y; 2020 Model S/X; 2021 Model 3/Y; 2021 Model S/X',
  letterRows: 22,
  latestQuarter: [ '2026Q3', 486532, 'false' ],
  latestProduction: [ '2026Q3', 464391, 'false' ],
  peak4q: [ '2023Q1-2023Q4', 1808581 ],
  windows: 44,
  latest4q: [ '2025Q4-2026Q3', 1742908 ],
  prev4q: [ '2025Q3-2026Q2', 1753475 ],
  diff: -65673,
  pct: '-3.6',
  low4qAfterPeak: [ '2025Q1-2025Q4', 1636129 ],
  ytd2026: 1324681,
  ytd2025: 1217902,
  ytdPct: '8.8',
  topQuarters: [
    [ '2025Q3', 497099, 'false' ],
    [ '2024Q4', 495570, 'false' ],
    [ '2026Q3', 486532, 'false' ]
  ],
  firstReportedQ3_2026: '486532',
  q2_2019: [ '95356', '95200' ],
  firstReportedSum: { '2015': 50517, '2016': 75890, '2017': 103020 },
  annual: {
    '2015': 50658,
    '2016': 76285,
    '2017': 103181,
    '2018': 245506,
    '2019': 367656,
    '2020': 499647,
    '2021': 936222,
    '2022': 1313851,
    '2023': 1808581,
    '2024': 1789226,
    '2025': 1636129,
    '2026': 1324681
  }
}
```

Things to check:

- The Q3 2026 figures (486,532 delivered, 464,391 produced) against the release, accession 0001628280-26-064366, https://www.sec.gov/Archives/edgar/data/1318605/000162828026064366/exhibit991111111.htm, and the Q3 2026 deck, 0001628280-26-066738, https://www.sec.gov/Archives/edgar/data/1318605/000162828026066738/exhibit9914.htm (operational summary also gives Q3 2025 497,099 and Q4 2025 418,227).
- Calendar 2023 deliveries (1,808,581) against the 2023 10-K, accession 0001628280-24-002390 ("In 2023, we produced 1,845,985 consumer vehicles and delivered 1,808,581 consumer vehicles").
- Q4 2024 (495,570) against the Q4 2024 deck, 0001628280-25-002993.
- The licence quote against https://www.sec.gov/about/privacy-information, section "Website Dissemination".
- The 2015-2017 shareholder-letter figures (`archive/letter-extract.csv`; the build checks each verbatim quote against the letter's extracted sentences). The 2017 quarterly letters sum to 103,181 deliveries; the 2017 10-K's model-group figures (101,420 Model S/X + 1,764 Model 3) sum to 103,184, a three-vehicle difference left as filed.
- Port check (before the shareholder-letter figures were added): every value in the earlier version (`datasets/sec-filings` `data/tesla-deliveries/tesla-quarterly.csv`, live at datahub.io/datapressr/tesla-production-deliveries) equals the value here (277 of 277 rows; value, approximate, first-reported value and accession compared). 12 rows for 2023Q2 and 2023Q3 now cite the Q2/Q3 2024 decks (0001628280-24-032603, 0001628280-24-043432; exhibit named `exhibit.htm`, missed by the earlier build), with the same figures. All 805 figures of the earlier audit file are in `data/tesla-all-reported.csv`; of the 82 extra figures, 60 come from those two decks and 22 from the 2015-2017 shareholder letters (10-K for 2017: accession 0001564590-18-002956, "we delivered 101,420 Model S and Model X vehicles and 1,764 Model 3 vehicles in 2017"). The letter figures replace 19 approximate release counts with exact ones and add 3 production rows (Q1-Q3 2015).
