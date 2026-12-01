# التشغيل والصيانة (Operations)

## النشر

المشروعان بياخدوا نفس الشجرة:

```bash
export CLOUDFLARE_API_TOKEN=...     # Pages:Edit + D1:Edit
export CLOUDFLARE_ACCOUNT_ID=...

npx -y wrangler@3 pages deploy . --project-name=mahattat --branch=main --no-bundle --commit-dirty=true
npx -y wrangler@3 pages deploy . --project-name=zaker-eg --branch=main --no-bundle --commit-dirty=true
```

- `--no-bundle` مقصودة: `_worker.js` متبني بالفعل، ولو سيبت wrangler يبني تاني ممكن يفصل الـfunctions.
- **ما تنشرش مجلد `web` لوحده** بالطريقة القديمة: النتيجة تطلع موقع static من غير API، وكل حاجة تبوظ.
- راجع بعد النشر: افتح `/api/config` (لازم يرجّع JSON)، وصفحة الرئيسية، وبنك الأسئلة.

### قبل كل نشرة

1. لو `zk.js` أو `zk.css` اتغيّروا: زوّد الرقم في `index.html` (`zk.css?v=N` و`zk.js?v=N`). من غير كده الـservice worker هيفضل يخدم النسخة القديمة للزوار.
2. لو بيانات الأسئلة اتغيّرت: زوّد `CACHE_V` في `_worker.js` (مثال `v16` ← `v17`). من غير كده `/api/lessons` و`/api/questions` هيفضلوا يرجّعوا أعداد قديمة لحد ٣٠ دقيقة.
3. سجّل معرّف النشرة الحالية قبل النشر، للرجوع:

```bash
npx -y wrangler@3 pages deployment list --project-name=mahattat
```

## الرجوع لنسخة قديمة (Rollback)

أسرع طريقة: Cloudflare Dashboard ← Workers & Pages ← المشروع ← Deployments ← اختار النشرة السابقة ← **Rollback to this deployment**.

بديل: أعد نشر نفس الشجرة من commit قديم:

```bash
git checkout <commit>
npx -y wrangler@3 pages deploy . --project-name=mahattat --branch=main --no-bundle --commit-dirty=true
git checkout main
```

الرجوع بيرجّع الكود، **مش البيانات**. لو الغلط كان في صفوف الأسئلة، ارجعها بـSQL (`hidden=2` للدفعة الغلط، أو استرجاع من backup).

## النسخ الاحتياطي للبيانات

قاعدة D1 هي مصدر الحقيقة، والريبو مالوش أي بيانات أسئلة.

```bash
# تصدير كامل
npx -y wrangler@3 d1 export mahattat-db --remote --output backup-$(date +%F).sql

# استرجاع
npx -y wrangler@3 d1 execute mahattat-db --remote --file backup-2026-12-01.sql
```

اعمل نسخة قبل أي تعديل جماعي (استيراد دفعة كبيرة، حذف، تغيير `hidden` لمئات الصفوف).

## تدوير المفاتيح والتوكنات

كل المفاتيح أسرار على مشروع Pages، مش في الكود.

```bash
npx -y wrangler@3 pages secret put GROQ_API_KEY --project-name=mahattat
npx -y wrangler@3 pages secret put OPENROUTER_API_KEY --project-name=mahattat
npx -y wrangler@3 pages secret put SESSION_SECRET --project-name=mahattat
npx -y wrangler@3 pages secret put TURSO_URL --project-name=zaker-eg
npx -y wrangler@3 pages secret put TURSO_TOKEN --project-name=zaker-eg
```

قواعد:

- `CLOUDFLARE_API_TOKEN` بتاع النشر بيتعمل بصلاحية محدودة (Pages:Edit + D1:Edit)، وبيتستخدم من جهاز النشر بس، وبيتحذف بعد ما تخلص. ما يتسجلش في أي ملف.
- أي توكن بيتحط في `.dev.vars` أو `.env` محلي، والاتنين في `.gitignore`.
- لو مفتاح اتسرّب: اعمل مفتاح جديد عند المزوّد، حدّث السر، احذف القديم، وبعدها بس انشر.
- `SESSION_SECRET` لو اتغيّر، كل الجلسات الحالية بتخرج وكل الناس هتسجل دخول من جديد. ده مقبول كإجراء أمني، بس قوله قبلها.

## مشاكل معروفة

| المشكلة | السبب | الحل |
|---|---|---|
| أعداد الأسئلة على الرئيسية قديمة | كاش `/api/*` لمدة ٣٠ دقيقة | غيّر `CACHE_V` وانشر |
| تعديل `zk.js` مش باين للزوار | رقم `?v=` ما اتغيّرش والـservice worker مخزّن النسخة القديمة | زوّد الرقم في `index.html` وانشر |
| درس مش ظاهر في التدريب | اسم الدرس في القاعدة مش مطابق حرفيًا لقائمة `curriculum.json` | صحّح الاسم في `exam_items.lesson` |
| مادة بترجّع قائمة فاضية | اسم المادة لازم بالعربي زي ما الواجهة بتنادي عليه (`subject=الأحياء` مش `biology`) | استخدم الاسم العربي بالظبط |
| السؤال بيظهر من غير صورة | مسار `image` غلط أو الصورة مش مرفوعة | راجع `figures/` و`q2223v2/` |
| "المساعد مش متاح" | كل الموديلات فشلت (مفاتيح ناقصة أو حدود يومية) | راجع الأسرار وحصة Workers AI |
| `/api/answer` بيرجّع `no_answer` | مفيش موديل رجّع JSON صالح، أو السؤال مالوش اختيارات ولا نص | عادي ومقصود: مفيش اختراع إجابات |
| التطبيق الأندرويد | غلاف WebView للموقع، ومفيش مشروع Gradle في الريبو | لو محتاج نسخة جديدة، اعمل مشروع Gradle يلفّ نفس الموقع |
| أسئلة المذكرات التجارية | ممنوع قانونيًا قبل إذن الناشر | ما تتضافش |

## نقاط مفتوحة (حالة المشروع)

- `lessonmap.json` و`diffmap.json` على staging مش متولّدين من آخر دفعات أسئلة.
- مجلد `questions/` فاضي في الريبو (كروبات قديمة)؛ الصور الفعلية في `figures/` و`q2223v2/`.
- مراجعة الدفعات العربية قبل النشر، وإعادة كتابة الأسئلة القديمة المولّدة لمستوى الامتحان.
- أسئلة كتب الوزارة بالإنجليزي اتعملت بـOCR، والعربي بالقراءة البصرية: بعض الصور والأرقام محتاجة مراجعة (`math_review=1`).
- أي تغيير على الموقع اللايف بيستنى موافقة صاحب المشروع.
