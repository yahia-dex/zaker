# ذاكر (Zaker) — بنك أسئلة الثانوية العامة

تطبيق ويب (PWA) مجاني لطلبة الثانوية العامة في مصر: أسئلة امتحانات سابقة حقيقية، وبنك أسئلة من كتب الوزارة بإجابات مولّدة بالذكاء الاصطناعي وموسومة كده، ومساعد مذاكرة بالمصري.

- الموقع الرسمي: https://mahattat.pages.dev (مشروع Cloudflare Pages باسم `mahattat` + قاعدة D1 باسم `mahattat-db`)
- نسخة المعاينة: https://zaker-eg.pages.dev (مشروع `zaker-eg` + قاعدة Turso)
- تطبيق أندرويد: https://mahattat.pages.dev/zaker.apk
- المالك: يحيى رضا (GitHub: `yahia-dex`)

المشروعان بينشروا نفس الشجرة دي. الـworker بيختار قاعدة البيانات من البيئة: لو `TURSO_URL` متسجّل بيشتغل على Turso عبر HTTP، غير كده بيستخدم D1 المربوطة.

## المستندات

| الملف | فيه إيه |
|---|---|
| [docs/architecture.md](docs/architecture.md) | الصفحات، الراوتر، مسارات الـAPI، الجداول، مسار التدريب خطوة بخطوة |
| [docs/data.md](docs/data.md) | نموذج بنك الأسئلة: كل عمود، معاني حالات الإجابة، صيغة JSON لاستيراد الإجابات، وسوم أزهر/عام |
| [docs/ai.md](docs/ai.md) | سلسلة الموديلات، شكل الـprompt، الكاش في D1، حدود الطبقة المجانية |
| [docs/operations.md](docs/operations.md) | النشر، الرجوع لنسخة قديمة، تدوير التوكن، المشاكل المعروفة |
| [docs/README-en.md](docs/README-en.md) | ملاحظات المشروع الأصلية بالإنجليزي (مرجع تاريخي) |

## التشغيل محليًا

الموقع static، فأي سيرفر ملفات بيمشي. لكن الـAPI محتاج Cloudflare Pages Functions + D1، فالأسهل تشغّل نسخة كاملة عبر wrangler:

```bash
# 1) نزّل الاعتماديات (مش محفوظة في الريبو)
npm i -D wrangler@3

# 2) اعمل قاعدة D1 محلية وطبّق السكيما
npx wrangler@3 d1 create mahattat-db        # مرة واحدة، بيرجّع database_id
npx wrangler@3 d1 execute mahattat-db --local --file schema.sql

# 3) شغّل الموقع مع الـfunctions
npx wrangler@3 pages dev . --d1 DB=mahattat-db
```

بعد كده افتح العنوان اللي wrangler بيطبعه. من غير بيانات أسئلة في القاعدة، الصفحات هتفتح فاضية: الشغل الحقيقي محتاج dump من قاعدة الإنتاج (شوف `docs/operations.md`).

ملفات سرية للتشغيل المحلي تتكتب في `.dev.vars` (مش بيتكمّت أبدًا):

```
SESSION_SECRET=...
GROQ_API_KEY=...
OPENROUTER_API_KEY=...
GOOGLE_CLIENT_ID=...
```

## النشر

```bash
export CLOUDFLARE_API_TOKEN=...      # Pages:Edit + D1:Edit
export CLOUDFLARE_ACCOUNT_ID=...

npx -y wrangler@3 pages deploy . --project-name=mahattat --branch=main --no-bundle --commit-dirty=true
npx -y wrangler@3 pages deploy . --project-name=zaker-eg --branch=main --no-bundle --commit-dirty=true
```

قبل كل نشرة: زوّد رقم `?v=` في `index.html` لو `zk.js` أو `zk.css` اتغيّروا، وزوّد `CACHE_V` في `_worker.js` لو بيانات الأسئلة اتغيّرت. التفاصيل والرجوع لنسخة قديمة في [docs/operations.md](docs/operations.md).

## خريطة الريبو

```
index.html          هيكل التطبيق، بيحمّل zk.css و zk.js برقم نسخة
zk.js               كل الواجهة: الراوتر، المواد، التدريب، الامتحان، بنك الأسئلة، المساعد
zk.css              الستايل
sw.js               service worker: كاش للملفات المنسوخة، والشبكة دايمًا لطلبات الذكاء الاصطناعي
_worker.js          كل مسارات الـAPI والمصادقة وسلسلة موديلات الذكاء الاصطناعي وواجهة Turso
_headers            هيدرز Cloudflare Pages
schema.sql          سكيما قاعدة البيانات كاملة (بدون بيانات)
curriculum.json     شجرة المواد: فصل ← درس
lessonmap.json      ربط السؤال بالدرس
diffmap.json        ربط السؤال بالصعوبة (1/2/3)
questions/ figures/ q2223v2/   أصول الأسئلة (صور الأشكال وكروبات الأسئلة)
katex/ fonts/ logo/            KaTeX محلي، خطوط، شعارات
manifest.webmanifest, icons    تثبيت PWA
privacy.html        صفحة الخصوصية
zaker.apk           غلاف أندرويد (WebView) للتحميل
old.html, app.js, learn.js     النسخة القديمة، للرجوع بس، مش مربوطة بالواجهة الحالية
```

## المفاتيح والأسرار (ممنوع تتكمّت)

| الاسم | فين | الغرض |
|---|---|---|
| `SESSION_SECRET` | المشروعين | توقيع كوكي الجلسة |
| `GOOGLE_CLIENT_ID` | mahattat | تسجيل الدخول بجوجل |
| `GROQ_API_KEY` | mahattat | مزوّد الذكاء الاصطناعي الأول |
| `OPENROUTER_API_KEY` | mahattat | مزوّد احتياطي |
| `TURSO_URL`, `TURSO_TOKEN` | zaker-eg | قاعدة المعاينة |
| binding `DB` | mahattat | قاعدة D1 |
| binding `AI` | المشروعين | Workers AI |

مفيش أي مفتاح أو توكن في الريبو. الريبو خاص (private).

## قاعدة المحتوى

- أسئلة رسمية من أوراق منشورة مجانًا بس (الوزارة، الأزهر، النماذج الاسترشادية). ممنوع استخراج من مذكرات تجارية.
- أي إجابة مش من مفتاح رسمي بتظهر موسومة: "إجابة غير مؤكدة" أو "إجابة ذكاء اصطناعي، غير رسمية".
