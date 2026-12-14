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

## 2b. Second pass: the 2016 ministry models

Same rules, same database. These came from the ministry model papers in the archive; all four were
read from their own text layers, so nothing was transcribed by guesswork.

| # | Paper | Year / model | Rows | Ids |
|---|---|---|---|---|
| 16 | Italian, ministry trial models 1-2 (half-year, second language) | 2016 | 48 mcq + 4 essay | `it2016-tm1-*`, `it2016-tm2-*` |
| 17 | Italian, ministry trial models 3-4 (half-year, second language) | 2016 | 47 mcq + 4 essay | `it2016-tm3-*`, `it2016-tm4-*` |
| 18 | Spanish, ministry guidance paper (أسئلة استرشادية 2015/2016) | 2016 | 37 mcq + 4 essay | `es2016-gm1-001..037`, `101..104` |
| 19 | German, ministry guidance paper (Experimentalfragen Klasse 12) | 2016 | 47 mcq + 4 essay | `de2016-gm1-001..047`, `101..104` |

Notes that apply to these four:
- The language papers give three options per question. The third option is stored in `c` and `d` is
  left empty, which is how the bank already stores its Italian, French, Spanish and German
  three-option rows.
- Each paper also has a true/false block (six items per model). The bank has no two-choice format, so
  those items are left out rather than forced into four options.
- One question was dropped by the duplicate check: the Spanish and Italian papers repeat a
  "chiedo il prezzo" situation item across models, and the bank keeps one copy.

Part 2 total: 455 rows across 19 papers.

## 2c. English 2016

The English 2016 ministry trial models ship with their own answer keys, so these are the first rows in
this work whose answers are the ministry's own rather than derived: `src='verified'`.

| # | Paper | Rows | Ids |
|---|---|---|---|
| 20 | English 2016 trial model 1 | 20 mcq | `en2016-tm1-001..020` |
| 21 | English 2016 trial model 2 | 19 mcq | `en2016-tm2-001..019` |
| 22 | English 2016 trial model 3 | 20 mcq | `en2016-tm3-001..020` |
| 23 | English 2016 trial model 4 | 20 mcq | `en2016-tm4-001..020` |

Each batch is 16 vocabulary and structure items plus 4 reading-comprehension items, and each reading
row carries its passage so it stands on its own. Model 2 question 13 is left out: the printed paper
drops options a and b, so there are no four options to store even though the key gives the answer.
The open-ended parts of these papers (situations, mini-dialogues, find-the-mistake, novel questions,
writing, translation) are not imported.

Part 2 total: 534 rows across 23 papers.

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

**D. Still open, fillable but not yet done:** the 2016 model papers for Arabic, philosophy,
history, geography, geology, psychology and economics; the pure maths and applied maths models for
2016 and 2017; Spanish 2017 (the actual first-round exam, `b4_2017`, 17 pages); national education 2025
exists as an answer key only.

**E. Needs visual transcription, not text extraction.** The maths model papers (`Diff_Int`, `Algebra_Geometry`,
`Statics`, `Dynamics` 2016-2017) and Spanish 2017 are image-based or have a text layer that scrambles
the formulas. Rebuilding an equation from that extraction would be guessing, so they are left for a
page-by-page visual pass.
