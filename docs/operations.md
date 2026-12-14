# التشغيل والصيانة (Operations)

## النشر

المشروعان بياخدوا نفس الشجرة، والنشر بيتم من `dist/` بعد البناء:

```bash
export CLOUDFLARE_API_TOKEN=...     # Pages:Edit + D1:Edit
export CLOUDFLARE_ACCOUNT_ID=...

node build.mjs                      # يبني dist/ من web/ + api/_worker.js
npx -y wrangler@3 pages deploy dist --project-name=mahattat --branch=main --no-bundle --commit-dirty=true
npx -y wrangler@3 pages deploy dist --project-name=zaker-eg --branch=main --no-bundle --commit-dirty=true
```

- `build.mjs` بياخد `web/` كجذر لـ`dist/` وحاطط `api/_worker.js` في `dist/_worker.js`. Cloudflare Pages محتاجة الملفين في نفس المجلد: الموقع من غير worker بيطلّع `/api/*` كلها 404.
- `--no-bundle` مقصودة: `_worker.js` متبني بالفعل، ولو سيبت wrangler يبني تاني ممكن يفصل الـfunctions.
- **ما تنشرش جذر الريبو ولا `web/` لوحدهم:** الجذر مالوش `index.html`، و`web/` مالهاش `_worker.js`. الرفع دايمًا من `dist/` بعد `node build.mjs`.
- `dist/` مش بيتكمّت، وبيتبني من الأول كل مرة (`build.mjs` بيمسحه قبل ما يبني).
- راجع بعد النشر: افتح `/api/config` (لازم يرجّع JSON)، وصفحة الرئيسية، وبنك الأسئلة.

### قبل كل نشرة

1. لو الواجهة اتغيّرت: سمّي ملفات الأصول باسم جديد (`web/zk-<رقم-أعلى>.js` و`zk-<رقم-أعلى>.css`) وعدّل `web/index.html` عليها. الأسماء الحالية: `zk-112.css` و`zk-2174116.css` و`zk-2174123.js`. مفيش `?v=` خلاص، والأصول متعلّمة `immutable` في `_headers` فمفيش طريقة تانية تخلّي المتصفح يشوف النسخة الجديدة.
2. لو بيانات الأسئلة اتغيّرت: زوّد `CACHE_V` في `api/_worker.js` (دلوقتي `v203`). من غير كده `/api/lessons` و`/api/questions` هيفضلوا يرجّعوا أعداد قديمة لحد ٣٠ دقيقة.
3. لو ملفات الأصول نفسها اتغيّرت: زوّد `var V` في `web/sw.js` (دلوقتي `mh-1796360500`) عشان الـservice worker يمسح الكاش القديم.
4. سجّل معرّف النشرة الحالية قبل النشر، للرجوع:

```bash
npx -y wrangler@3 pages deployment list --project-name=zaker-eg
```

## الرجوع لنسخة قديمة (Rollback)

أسرع طريقة: Cloudflare Dashboard ← Workers & Pages ← المشروع ← Deployments ← اختار النشرة السابقة ← **Rollback to this deployment**.

بديل: أعد نشر نفس الشجرة من commit قديم:

```bash
git checkout <commit>
node build.mjs
npx -y wrangler@3 pages deploy dist --project-name=zaker-eg --branch=main --no-bundle --commit-dirty=true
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
| تعديل الواجهة مش باين للزوار | اسم الأصل `zk-*` ما اتغيّرش، والأصول `immutable` في `_headers` | سمّي ملف جديد برقم أعلى وعدّل `index.html`، وزوّد `var V` في `sw.js` |
| درس مش ظاهر في التدريب | اسم الدرس في القاعدة مش مطابق حرفيًا لقائمة `curriculum.json` | صحّح الاسم في `exam_items.lesson` |
| مادة بترجّع قائمة فاضية | اسم المادة لازم بالعربي زي ما الواجهة بتنادي عليه (`subject=الأحياء` مش `biology`) | استخدم الاسم العربي بالظبط |
| السؤال بيظهر من غير صورة | مسار `image` غلط أو الصورة مش مرفوعة | راجع `figures/` و`q2223v2/` |
| "المساعد مش متاح" | كل الموديلات فشلت (مفاتيح ناقصة أو حدود يومية) | راجع الأسرار وحصة Workers AI |
| `/api/answer` بيرجّع `no_answer` | مفيش موديل رجّع JSON صالح، أو السؤال مالوش اختيارات ولا نص | عادي ومقصود: مفيش اختراع إجابات |
| التطبيق الأندرويد | غلاف WebView للموقع، ومفيش مشروع Gradle في الريبو | لو محتاج نسخة جديدة، اعمل مشروع Gradle يلفّ نفس الموقع |
| أسئلة المذكرات التجارية | ممنوع قانونيًا قبل إذن الناشر | ما تتضافش |

## نقاط مفتوحة (حالة المشروع)

- `lessonmap.json` و`lessonmap2.json` على staging مش متولّدين من آخر دفعات أسئلة (`diffmap.json` اتشال، الموقع الحي مش بيخدمه).
- مجلد `questions/` فاضي في الريبو (كروبات قديمة)؛ الصور الفعلية في `figures/` و`q2223v2/`.
- مراجعة الدفعات العربية قبل النشر، وإعادة كتابة الأسئلة القديمة المولّدة لمستوى الامتحان.
- أسئلة كتب الوزارة بالإنجليزي اتعملت بـOCR، والعربي بالقراءة البصرية: بعض الصور والأرقام محتاجة مراجعة (`math_review=1`).
- أي تغيير على الموقع اللايف بيستنى موافقة صاحب المشروع.

## البيئات

| | الإنتاج | المعاينة |
|---|---|---|
| الرابط | `zaker-eg.pages.dev` | `accounts.zaker-eg.pages.dev` |
| المشروع | `zaker-eg` | `zaker-eg` |
| الفرع | `main` | `accounts` |

الاتنين بيقروا **نفس قاعدة Turso**، فالتجربة على المعاينة بتكتب في نفس البيانات.

متغيّرات البيئة على الإنتاج: `TURSO_URL` (نص عادي)، `TURSO_TOKEN`، `SESSION_SECRET`، `GROQ_API_KEY`، `GEMINI_KEY`، `NVIDIA_API_KEY`، `RESEND_API_KEY`، `OWNER_EMAILS` (إيميلات المالك مفصولة بفاصلة)، `ADMIN_CLAIM` (سيبه مش `1` في الإنتاج).

**تحذير مهم:** تحديث متغيّرات البيئة عن طريق API بيمسح القيم اللي مش مبعوتة، وCloudflare مش بيرجّع قيم الـsecrets. فمتحاولش تعدّل `env_vars` بـPATCH جزئي؛ إما من الداشبورد، أو ابعت كل المفاتيح بقيمها في نفس الطلب.

## الرجوع لنسخة قديمة

```bash
curl -X POST -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/pages/projects/zaker-eg/deployments/<deployment-id>/rollback"
```

كل نسخة محتفظة بمتغيّرات بيئتها وقت النشر، فالرجوع بيرجّع الموقع شغال حتى لو البيئة اتغيّرت بعدها.
