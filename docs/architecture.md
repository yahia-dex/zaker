# ذاكر (Zaker) — بنك أسئلة الثانوية العامة

تطبيق ويب (PWA) مجاني لطلبة الثانوية العامة في مصر: أسئلة امتحانات سابقة حقيقية، وبنك أسئلة من كتب الوزارة بإجابات مولّدة بالذكاء الاصطناعي وموسومة كده، ومساعد مذاكرة بالمصري.

- الموقع الرسمي: https://zaker-eg.pages.dev (مشروع Cloudflare Pages باسم `zaker-eg` + قاعدة Turso)
- نسخة المعاينة: نفس مشروع Pages على فرع غير `main` (مثلًا `--branch subjfix` → `subjfix.zaker-eg.pages.dev`)
- تطبيق أندرويد: https://zaker-eg.pages.dev/zaker.apk
- نشر قديم لسه شغال بنسخة أقدم من الواجهة: https://mahattat.pages.dev (مشروع `mahattat` + D1)
- المالك: يحيى رضا (GitHub: `yahia-dex`)

نفس الشجرة دي بتتشغّل على المشروعين. الـworker بيختار قاعدة البيانات من البيئة: لو `TURSO_URL` متسجّل بيشتغل على Turso عبر HTTP، غير كده بيستخدم D1 المربوطة.

الإصدار الحالي: أصول `zk-112.css` + `zk-2174116.css` + `zk-2174123.js`، `CACHE_V = v203`، `sw.js` فيه `var V = 'mh-1796360500'` (نشرة `2ad99c71`).

## المستندات

| الملف | فيه إيه |
|---|---|
| [docs/architecture.md](docs/architecture.md) | الصفحات، الراوتر، مسارات الـAPI، الجداول، مسار التدريب خطوة بخطوة |
| [docs/data.md](docs/data.md) | نموذج بنك الأسئلة: كل عمود، معاني حالات الإجابة، صيغة JSON لاستيراد الإجابات، وسوم أزهر/عام |
| [docs/ai.md](docs/ai.md) | سلسلة الموديلات، شكل الـprompt، الكاش في D1، حدود الطبقة المجانية |
| [docs/operations.md](docs/operations.md) | النشر، الرجوع لنسخة قديمة، تدوير التوكن، المشاكل المعروفة |
| [docs/update-2026-12-03.md](docs/update-2026-12-03.md) | تحديث 3 ديسمبر: صفحة المواد، تسجيل الدخول، إصلاح العربي في المعادلات، الدارك مود كزرار، الفيديو بالعرض |
| [docs/README-en.md](docs/README-en.md) | ملاحظات المشروع الأصلية بالإنجليزي (مرجع تاريخي) |

## التشغيل محليًا

الموقع static، فأي سيرفر ملفات بيمشي. لكن الـAPI محتاج Cloudflare Pages Functions + D1، فالأسهل تشغّل نسخة كاملة عبر wrangler:

```bash
# 1) نزّل الاعتماديات (مش محفوظة في الريبو)
npm i -D wrangler@3

# 2) اعمل قاعدة D1 محلية وطبّق السكيما
npx wrangler@3 d1 create mahattat-db        # مرة واحدة، بيرجّع database_id
npx wrangler@3 d1 execute mahattat-db --local --file api/schema.sql

# 3) ابنِ مجلد النشر (web/ + api/_worker.js)
node build.mjs

# 4) شغّل الموقع مع الـfunctions
npx wrangler@3 pages dev dist --d1 DB=mahattat-db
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

node build.mjs                       # dist/ = web/ + api/_worker.js
npx -y wrangler@3 pages deploy dist --project-name=mahattat --branch=main --no-bundle --commit-dirty=true
npx -y wrangler@3 pages deploy dist --project-name=zaker-eg --branch=main --no-bundle --commit-dirty=true
```

النشر من `dist/` بس: جذر الريبو مالوش `index.html`، و`web/` مالهاش `_worker.js`، فالاتنين لوحدهم مش موقع شغّال.

قبل كل نشرة: اعمل نسخة أصول جديدة `zk-NN.js/css` برقم أعلى وعدّل `web/index.html` عليها (لأن `/zk-*` متعلّم `immutable` في `_headers`)، وزوّد `CACHE_V` في `api/_worker.js`، وزوّد `var V` في `web/sw.js`. التفاصيل والرجوع لنسخة قديمة في [docs/operations.md](docs/operations.md) و[docs/update-2026-12-03.md](docs/update-2026-12-03.md).

## خريطة الريبو

```
build.mjs           البناء: بيجمع web/ + api/_worker.js في dist/ (مجلد النشر الوحيد)
dist/               مخرجات البناء، مش بيتكمّت

web/                كل اللي المتصفح بيحمّله (ده اللي بيتحط في جذر dist/)
  index.html        هيكل التطبيق، بيحمّل zk-112.css و zk-2174116.css و zk-2174123.js
  zk-2174123.js     كل الواجهة: الراوتر، المواد، التدريب، الامتحان، بنك الأسئلة، الشرح، المساعد، الثيم
  zk-112.css, zk-2174116.css   الستايل (نور ودارك)
  about.html        صفحة «عن المنصة»
  privacy.html      صفحة الخصوصية
  404.html          صفحة مش موجود
  sw.js             service worker: كاش للملفات المنسوخة، والشبكة دايمًا لطلبات الذكاء الاصطناعي
  _headers          هيدرز Cloudflare Pages
  curriculum.json   شجرة المواد: فصل ← درس
  lessonmap.json, lessonmap2.json   ربط السؤال بالدرس
  figures/, q2223v2/   صور الأشكال وأصول الأسئلة
  sharh/            ملفات فيديوهات الشرح (يوتيوب)
  katex/ fonts/ logo/            KaTeX محلي، خطوط، شعارات
  manifest.webmanifest, robots.txt, llms.txt, sitemap.xml, og.png   تثبيت PWA وملفات الزحف وصورة المشاركة
  zaker.apk         غلاف أندرويد (WebView) للتحميل

api/
  _worker.js        كل مسارات الـAPI والمصادقة وسلسلة موديلات الذكاء الاصطناعي وواجهة Turso (بيتحط في جذر dist/)
  schema.sql        سكيما قاعدة البيانات كاملة (بدون بيانات، مش بيتنشر)

assets/             الأصول الأصلية (خطوط، لوجو، أيقونات، صورة المشاركة) - فيه نسخة منها في web/
docs/               ملفات الشرح والملاحظات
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
