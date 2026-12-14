# Part 2: official questions added, and the gaps that cannot be filled

Work branch: `ai-out-official-in/staging/ai-out-official-in` in `yahia-dex/zaker`.
Database: `zaker-yahia-dex` (Turso), the same database the live site reads. Every batch below has a
`part2_*_insert.sql` file with the exact rows and a `DELETE` rollback, plus a `.json` manifest.

## 1. What was removed (Part 1)

`hidden=1` on the 82 AI-written questions only: physics `phy-gen-001..050` (50), chemistry
`chem-gen-001..030` (30), applied maths `apm2025-gm1-019`, `apm2025-gm1-020` (2).
The 387 real exam questions that carried an AI-derived answer stay in the bank, as chosen.
`part1_remove_ai.sql`, `part1_ids.json`.

## 2. What was added (Part 2)

15 papers, 260 questions, every one traced to an official paper with its year, round and page.

| # | Paper | Year / round | Rows | Ids |
|---|---|---|---|---|
| 1 | Statistics | 2024, first round | 12 mcq | `st2024-gm1-001..012` |
| 2 | Religious education (Islamic) | 2026, first round | 25 mcq | `moe-din-2026-1-1..25` |
| 3 | Biology | 2017, first round | 6 mcq + 13 essay | `bio2017-gm1-001..019` |
| 4 | Biology | 2015, first round | 5 mcq + 7 essay | `bio2015-gm1-001..005`, `101..107` |
| 5 | Biology | 2014, first round | 3 mcq + 10 essay | `bio2014-gm1-001..013` |
| 6 | Biology | 2016, trial model 1 | 4 mcq + 9 essay | `bio2016-tm1-001..013` |
| 7 | Biology | 2016, trial model 2 | 3 mcq + 10 essay | `bio2016-tm2-001..013` |
| 8 | Biology | 2016, trial model 3 | 3 mcq + 11 essay | `bio2016-tm3-001..014` |
| 9 | Biology | 2016, trial model 4 | 4 mcq + 11 essay | `bio2016-tm4-001..015` |
| 10 | Biology | 2016, mid-year trial | 8 mcq + 11 essay | `bio2016-mid-001..019` |
| 11 | Applied maths (statics) | 2018, first round | 6 mcq + 2 essay | `apm2018-gm1-001..008` |
| 12 | Applied maths (dynamics) | 2018, first round | 7 mcq + 3 essay | `apm2018-gm1-101..110` |
| 13 | German (second language) | 2023, first round | 25 mcq | `de2023-gm1-001..025` |
| 14 | Italian (second language) | 2023, first round | 29 mcq + 2 essay | `it2023-gm1-001..031` |
| 15 | Spanish (second language) | 2023, first round | 29 mcq + 2 essay | `es2023-gm1-001..031` |

Conventions applied:
- Essay-era papers are imported faithfully as `kind='essay'` with the answer left empty. No answer
  was invented for them; where the ministry model answer exists it sits in `explanation`.
- Answers for mcq rows that the paper ships no key for are derived from the text and the curriculum,
  and every such row says so in `explanation`; `src='unv'` marks them. Rows whose answer comes from
  the ministry key carry `src='verified'`.
- Figure questions are left out, the way the bank already treats them.
- 2020 and 2021 stay out of the bank, per the standing rule.

Live effect, measured on the question feed (immediate) rather than the cached counter:
biology 529 -> 616 servable plus the essay rows, German 280 -> 305, Italian 320 -> 351,
Spanish 244 -> 275, statistics 336, applied maths 366 -> 384, Islamic religious education 227.

## 3. Gaps that cannot be filled from the papers he has

**A. The archive holds no paper at all for these subject-years**, so nothing can be extracted:
- Spanish: 2014, 2015, 2016, 2022, 2024, 2025, 2026
- Italian: 2022, 2024, 2025, 2026
- German: 2016, 2022, 2026
- Christian religious education: 2014, 2015, 2016, 2022, 2024, 2025, 2026 (the only 2026
  religious-education file in the archive is the Islamic paper)
- Islamic religious education: 2016, 2022, 2024, 2025
- National education: 2014-2022, 2024, 2026
- Economics: 2014, 2015, 2017, 2018, 2019, 2024, 2025, 2026
- Philosophy: 2025, 2026
- Geology: 2025, 2026

**B. The paper exists but cannot be read reliably.** German 2025: the only copy is a phone-photo
mirror (`1v7SvZu_7WUIPhxQMcK8HjY_7V5sYAdZg`) with grey redaction blocks over parts of the passages and
options. Transcribing it would mean guessing at missing words, so it was skipped.

**C. The year is a duplicate, not a gap.** Statistics 2022 is the same file as 2023; economics 2022
is the same file as 2023. Nothing to add.

**D. Still open, fillable but not yet done:** the 2016 model papers for English, Italian, pure maths,
applied maths (2016 and 2017), philosophy, history, geography, geology, Arabic, psychology and
economics; statistics 2022/2024 models; national education 2025 exists as an answer key only.
