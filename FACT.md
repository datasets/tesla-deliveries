# Fact check: tesla-deliveries

Claim (README "What stands out"): Tesla delivered 1,742,908 vehicles in the four quarters to September 2026 (Q4 2025 to Q3 2026), 3.6% (65,673) fewer than in its best four quarters, calendar 2023 (1,808,581). The four-quarter total fell to 1,636,129 in calendar 2025 and has recovered since; deliveries in Q1-Q3 2026 (1,324,681) were 8.8% above Q1-Q3 2025 (1,217,902). The biggest quarter is Q3 2025 (497,099); Q3 2026 (486,532) is third, after Q4 2024 (495,570). The lead paragraph also gives Q3 2026 production, 464,391.

"Best four quarters" is the maximum over every run of four consecutive quarters, Q1 2015 to Q3 2026. All quarters in the peak, latest and low windows are exact figures (`approximate` = false); only 2015-2017 deliveries are approximate.

Columns used (comma split is safe for columns 1-10; only `evidence`, the last column, contains commas): 1 quarter, 2 measure, 3 model_group, 4 value, 5 approximate, 10 first_reported_value.

Recompute (run in the dataset root):

```sh
node -e 'const L=require("fs").readFileSync("data/tesla-quarterly.csv","utf8").trim().split("\n").slice(1).map(l=>l.split(","));const tot=m=>L.filter(r=>r[1]==m&&r[2]=="Total").map(r=>[r[0],+r[3],r[4]]);const D=tot("deliveries"),P=tot("production");const roll=D.slice(3).map((r,i)=>[D[i][0]+"-"+r[0],D.slice(i,i+4).reduce((s,x)=>s+x[1],0)]);const peak=roll.reduce((a,b)=>b[1]>a[1]?b:a),last=roll.at(-1),low=roll.filter(r=>r[0]>peak[0]).reduce((a,b)=>b[1]<a[1]?b:a);const ytd=y=>D.filter(r=>r[0].startsWith(y)&&r[0]<=y+"Q3").reduce((s,r)=>s+r[1],0);const yr={};for(const [q,v] of D)yr[q.slice(0,4)]=(yr[q.slice(0,4)]||0)+v;console.log({rows:L.length,approxRows:L.filter(r=>r[4]=="true").length,latestQuarter:D.at(-1),latestProduction:P.at(-1),peak4q:peak,latest4q:last,diff:last[1]-peak[1],pct:(100*(last[1]/peak[1]-1)).toFixed(1),low4qAfterPeak:low,ytd2026:ytd("2026"),ytd2025:ytd("2025"),ytdPct:(100*(ytd("2026")/ytd("2025")-1)).toFixed(1),topQuarters:[...D].sort((a,b)=>b[1]-a[1]).slice(0,3),firstReportedQ3_2026:L.find(r=>r[0]=="2026Q3"&&r[1]=="deliveries"&&r[2]=="Total")[9],annual:yr})'
```

Output:

```
{
  rows: 277,
  approxRows: 50,
  latestQuarter: [ '2026Q3', 486532, 'false' ],
  latestProduction: [ '2026Q3', 464391, 'false' ],
  peak4q: [ '2023Q1-2023Q4', 1808581 ],
  latest4q: [ '2025Q4-2026Q3', 1742908 ],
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
  annual: {
    '2015': 50517,
    '2016': 75890,
    '2017': 103020,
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
- Port check: every value in the earlier version (`datasets/sec-filings` `data/tesla-deliveries/tesla-quarterly.csv`, live at datahub.io/datapressr/tesla-production-deliveries) equals the value here (277 of 277 rows; value, approximate, first-reported value and accession compared). 12 rows for 2023Q2 and 2023Q3 now cite the Q2/Q3 2024 decks (0001628280-24-032603, 0001628280-24-043432; exhibit named `exhibit.htm`, missed by the earlier build), with the same figures. All 805 figures of the earlier audit file are in `data/tesla-all-reported.csv`; the 60 extra figures come from those two decks.
