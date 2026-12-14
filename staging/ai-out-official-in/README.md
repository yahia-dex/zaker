# إزالة أسئلة AI وإضافة أسئلة من أوراق رسمية

فرع مراجعة وسجل. كل التغييرات هنا **مطبَّقة فعلًا** على قاعدة البيانات، وكل ملف SQL يحمل أمر تراجع (rollback) خاصًّا به.

## ما تم

| الدفعة | الملف | الأسئلة | المصدر |
|---|---|---|---|
| إخفاء أسئلة AI | `part1_remove_ai.sql` + `part1_ids.json` | ٨٢ سؤالًا مولّدًا (فيزياء ٥٠، كيمياء ٣٠، تطبيقية ٢) | قرار المستخدم |
| إحصاء ٢٠٢٤ | `part2_stat2024_insert.sql` | ١٢ اختيار من متعدد | ورقة رسمية، الإجابات محسوبة ومطابقة للاختيارات |
| تربية دينية إسلامية ٢٠٢٦ | `part2_re_islamic_2026_insert.sql` | ٢٥ اختيار من متعدد | الورقة + نموذج إجاباتها (ص٦) |
| أحياء ٢٠١٧ | `part2_bio2017_insert.sql` | ٦ اختيار من متعدد + ١٣ بلوك مقالي | الورقة الرسمية |
| أحياء ٢٠١٥ (١أ) | `part2_bio2015_insert.sql` | ٥ اختيار من متعدد | الورقة + نموذج إجابة الوزارة |
| أحياء ٢٠١٥ (مقالي) | `part2_bio2015_essay_insert.sql`, `part2_bio2015_essay2_insert.sql` | ٧ بلوكات مقالية | نفس النموذج الرسمي، الإجابة في حقل explanation |

الإجمالي: ٦٨ سؤالًا. الأسئلة المخدومة: ١٠٨٤٨ ← ١١٩١٦ في قاعدة البيانات (والعدّاد العام ١٠٨٣١ ← ١٠٨٩٩ بعد فلتر الأسئلة غير القابلة للحل).

## الترتيب

1. نسخة احتياطية قبل أي تطبيق: `turso db shell zaker-yahia-dex ".dump questions" > backup.sql`
2. شغّل ملف الـ insert، وتحقّق من العدد
3. للتراجع: آخر أوامر كل ملف

## ملاحظة عن المعاينة

المشروع والنسخ التجريبية تقرأ نفس قاعدة البيانات، فليس هناك قاعدة preview منفصلة. لذلك المعاينة هنا ملفات SQL + صفحة ثابتة، وليست موقعًا حيًّا.

## Biology 2016 (all four official trial models + the mid-year trial)

| paper | rows | mcq | essay | answers |
|---|---|---|---|---|
| trial model 1 | 13 | 4 | 9 | derived (no key ships with the paper) |
| trial model 2 | 13 | 3 | 10 | derived |
| trial model 3 | 14 | 3 | 11 | derived |
| trial model 4 | 15 | 4 | 11 | derived |
| mid-year trial | 19 | 8 | 11 | derived |

Session is «نموذج تجريبي», year 2016. Figure blocks, matching tables, and any item whose
numbers the scan mangles were left out rather than guessed. One exact duplicate across
models was dropped. Files: part2_bio2016_model{1,2,3,4}_insert.sql and part2_bio2016_mid_insert.sql,
each with its rollback in the same file.
