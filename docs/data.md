# نموذج البيانات (Question bank model)

## مجموعتان مختلفتان

1. **بنك الأسئلة** — جدول `exam_items` (+ `item_streams`). ده اللي بيظهر في `#/bank` والتدريب من نوع `book` و`exam`. مصدره كتب الوزارة والأوراق الرسمية، وكثير منه من غير مفتاح إجابة رسمي.
2. **أسئلة التدريب** — جداول `questions` و`questions_x` (والـview `questions_all`). دي أسئلة الامتحانات الحقيقية اللي ليها مفتاح، وأسئلة مولّدة بالذكاء الاصطناعي، وأسئلة بدون مفتاح.

## `exam_items` — كل عمود

| العمود | النوع | معناه |
|---|---|---|
| `id` | TEXT PK | معرّف السؤال. `mbk-<مادة>-<رقم>` لأسئلة كتب الوزارة، ومعرّفات الأوراق الرسمية لأسئلة الامتحانات. |
| `kind` | TEXT | `book` (من كتاب الوزارة) أو `exam` (امتحان سابق). |
| `year` | INTEGER | سنة الامتحان أو سنة الكتاب. |
| `section` | TEXT | الشعبة: `علمي` / `أدبي` / `مشترك` (الافتراضي `مشترك`). |
| `subject` | TEXT | اسم المادة **بالعربي بالظبط** زي ما الواجهة بتنادي عليه (مثال: `الأحياء`). الاسم الغلط = صفر نتائج. |
| `lesson` | TEXT | اسم الدرس. لازم يطابق قائمة الدروس الثابتة للمادة في `curriculum.json` وإلا السؤال يبقى غير مرئي في التدريب. |
| `unit` | TEXT | الوحدة/الفصل. |
| `exam_type` | TEXT | نوع الورقة (دور أول/دور ثاني/نموذج استرشادي...). |
| `session` | TEXT | الجلسة كما هي في المصدر. |
| `source_kind` | TEXT | نوع المصدر (كتاب وزارة، ورقة رسمية، إعادة نشر...). |
| `source_label` | TEXT | نص المصدر اللي بيتعرض للطالب، وفيه غالبًا رقم الصفحة. |
| `source_url` | TEXT | لينك الـPDF الأصلي. |
| `page` | INTEGER | رقم الصفحة في المصدر. |
| `q_type` | TEXT | نوع السؤال: اختياري / مقالي / صح وغلط... |
| `ord` | INTEGER | ترتيب السؤال داخل المصدر (وبيه يترتب البنك). |
| `image` | TEXT | مسار صورة السؤال (مثال `figures/bio/2021_1_17.0.webp` أو `q2223v2/علمي/...webp`). |
| `body` | TEXT | نص السؤال (ممكن يكون فيه HTML لمعادلات). |
| `choices` | TEXT | الاختيارات كـJSON string: `["أ) ...","ب) ...","ج) ...","د) ..."]`. |
| `answer` | TEXT | حرف الإجابة الصح من مفتاح رسمي: `a`..`e`. **بيتعرض للطالب بس لو `answer_status='confirmed_official'`.** |
| `answer_status` | TEXT | `confirmed_official` = مفتاح رسمي مؤكد. أي قيمة تانية (`unconfirmed` الافتراضي) = مفيش مفتاح منشور. |
| `ai_answer` | TEXT | حرف الإجابة اللي اقترحه الذكاء الاصطناعي (لما مفيش مفتاح). |
| `ai_answer_text` | TEXT | نص الإجابة المولّدة (للمقالي أو لما الحرف مش متاح). |
| `ai_explanation` | TEXT | سبب الإجابة المولّد. |
| `ai_confidence` | TEXT | `high` / `medium` / `low`. |
| `ai_label` | TEXT | الوسم الثابت اللي بيتعرض: "إجابة ذكاء اصطناعي، غير رسمية". |
| `book_answer` | TEXT | إجابة مطبوعة في كتاب الوزارة نفسه (لو موجودة)، منفصلة عن المفتاح الرسمي. |
| `note` | TEXT | ملاحظة تظهر للطالب (مثال "السؤال فيه شكل ناقص"). |
| `needs_visual` | INTEGER | ١ = السؤال بيعتمد على شكل/جدول لازم يتشاف. |
| `math_review` | INTEGER | ١ = أرقام/رموز محتاجة مراجعة بشرية. |
| `needs_review` | INTEGER | ١ = محتاج مراجعة عامة قبل ما يتعتمد. |
| `batch_id` | TEXT | الدفعة اللي السؤال جه منها (لتتبع الاستيراد والتراجع). |
| `hidden` | INTEGER | `0` = ظاهر لايف، `2` = مستورد بس مخفي (مرحلة قبل النشر). **أي حاجة غير 0 مش بتظهر.** |
| `imported_at` | INTEGER | وقت الاستيراد (epoch ms). |

## `item_streams` — وسم أزهر/عام

| العمود | معناه |
|---|---|
| `item_id` | معرّف السؤال في `exam_items`. |
| `stream` | الوسم: `أزهر` أو `عام`. |
| `batch_id` | دفعة الاستيراد. |
| `hidden` | نفس منطق `exam_items`: 0 ظاهر، 2 مخفي. |

- السؤال الواحد ممكن يكون له أكتر من صف (أزهر + عام) لو نفس السؤال جه في الامتحانين.
- الـAPI بيرجّع الوسوم مع كل سؤال في الحقل `streams`، والواجهة بتحوّل أي قيمة غير `أزهر` لعرض `عام`.
- الفلترة: `/api/bank?stream=أزهر` بتضيف `EXISTS (SELECT 1 FROM item_streams ...)`.
- في التدريب، أسئلة الامتحانات (`pool='e'`) بتاخد وسومها من `item_streams`، وأسئلة الجدول القديم (`pool='q'`) بتاخد `["عام"]` تلقائيًا.
- العدّادات المجمّعة: `/api/bankcounts` بيرجّع صف لكل (kind, section, subject, stream) بعدد الأسئلة الظاهرة، وده اللي الرئيسية بتعرض منه أرقام كل مادة مع العلامتين.

## `questions` / `questions_x`

| العمود | معناه |
|---|---|
| `id` | مثال `phy-2025-s1-q12`. |
| `subject`, `lesson`, `year`, `session` | نفس منطق البنك. |
| `body` | نص السؤال. |
| `a`, `b`, `c`, `d` | الاختيارات. |
| `answer` | `a`..`d` (أو `?` لو غير معروف). |
| `explanation` | الشرح. |
| `figs` | JSON list لصور الأشكال. |
| `ord` | الترتيب. |
| `hidden` | 0 ظاهر، غير كده مخفي. |
| `src` | `verified` = امتحان حقيقي بمفتاح، `ai` = مولّد بالذكاء الاصطناعي، `na` = حقيقي بدون مفتاح. |

`questions_all` = `questions` UNION ALL `questions_x`، وهي اللي كل الاستعلامات بتقرأ منها.

## حالات الإجابة ومعانيها في الواجهة

| الحالة | العمود | اللي الطالب بيشوفه |
|---|---|---|
| مفتاح رسمي مؤكد | `answer_status='confirmed_official'` + `answer` | الإجابة الصح والشرح، من غير أي تحذير. |
| مفتاح كتاب الوزارة | `book_answer` | إجابة الكتاب، موسومة إنها من الكتاب. |
| إجابة ذكاء اصطناعي | `ai_answer` / `ai_answer_text` + `ai_label` | الإجابة + "إجابة ذكاء اصطناعي، غير رسمية" + درجة الثقة. |
| بدون إجابة | مفيش أي حاجة | `{error:"no_answer"}`، والواجهة بتقول "مفيش إجابة" بدل ما تخترع. |

قاعدة ثابتة: الإجابة مش بتتعرض كأنها مفتاح رسمي إلا لو `answer_status='confirmed_official'`.

## صيغة JSON لاستيراد الإجابات

دفعات الإجابات (زي دفعات الأحياء/الكيمياء/الفيزياء) بتتسلّم كـJSON بالشكل ده، سجل لكل سؤال:

```json
[
  {
    "uid": "mbk-biology-0041",
    "answer": "ب",                        // حرف الإجابة، أو نص الإجابة للمقالي
    "confidence": "high",                  // high | medium | low
    "explanation": "شرح قصير بالمصري أو بالفصحى"
  }
]
```

قواعد التحويل للقاعدة:

| حقل JSON | العمود |
|---|---|
| `uid` | `exam_items.id` (شرط التحديث) |
| `answer` (حرف واحد a-e أو أ-هـ) | `ai_answer` |
| `answer` (نص أطول) | `ai_answer_text` |
| `confidence` | `ai_confidence` |
| `explanation` | `ai_explanation` |
| ثابت | `ai_label = 'إجابة ذكاء اصطناعي، غير رسمية'` |

مثال تحويل لـSQL:

```sql
UPDATE exam_items
SET ai_answer      = 'b',
    ai_confidence  = 'high',
    ai_explanation = '...',
    ai_label       = 'إجابة ذكاء اصطناعي، غير رسمية'
WHERE id = 'mbk-biology-0041'
  AND ai_answer IS NULL AND ai_answer_text IS NULL;   -- ما يكتبش فوق إجابة موجودة
```

الـworker بيعمل نفس التحديث بنفس الشرط في `/api/answer`، فلو السؤال اتولّد مرة، الإجابة بتتخزن وبتتقدم من الكاش بعد كده.

## إضافة أسئلة جديدة

1. جهّز ملف SQL فيه `INSERT OR IGNORE INTO exam_items (...)` و`INSERT OR IGNORE INTO item_streams (...)`، وحط `hidden=2` في الأول لو عايز تراجع قبل النشر.
2. طبّقه: `npx wrangler@3 d1 execute mahattat-db --remote --file dump.sql`
3. راجع الأسئلة على staging.
4. انشرها: `UPDATE exam_items SET hidden=0 WHERE batch_id='...'` و`UPDATE item_streams SET hidden=0 WHERE batch_id='...'`.
5. غيّر `CACHE_V` في `api/_worker.js` ثم `node build.mjs` وانشر `dist/`، وإلا العدّادات هتفضل قديمة ٣٠ دقيقة أو أكتر.

ملاحظة: D1 واحدة مشتركة بين staging والإنتاج، فالصفوف اللي بتتضاف بتبقى موجودة في الاتنين؛ اللي بيفصل بينهم هو `hidden`.

## استعلامات مفيدة

```sql
-- الأسئلة القابلة للحل في مادة
SELECT subject, COUNT(*) FROM exam_items
WHERE hidden=0 AND kind='book' AND answer_status='confirmed_official'
GROUP BY subject;

-- توزيع وسوم أزهر/عام
SELECT stream, COUNT(*) FROM item_streams WHERE hidden=0 GROUP BY stream;

-- أسئلة محتاجة شكل
SELECT id, subject, source_label FROM exam_items WHERE hidden=0 AND needs_visual=1 LIMIT 20;

-- أسئلة من غير أي إجابة
SELECT COUNT(*) FROM exam_items
WHERE hidden=0 AND answer_status<>'confirmed_official'
  AND COALESCE(ai_answer,'')='' AND COALESCE(ai_answer_text,'')='' AND COALESCE(book_answer,'')='';
```
