# ذاكر — نسخة React (فرع `react-preview`)

إعادة بناء واجهة ذاكر بـ **React 18 + Vite**، **Tailwind CSS 3 + PostCSS**، و**Framer Motion**.
الـAPI نفسه، والـworker نفسه، وقاعدة البيانات نفسها. مفيش أي تغيير في `api/_worker.js`.

## الحالة

اتحوّل: الهيدر والتنقل والوضع الليلي، الرئيسية، المواد، صفحة المادة والدروس، حل الأسئلة (اختيار من متعدد ومقالي،
الصح والغلط، الشرح، وسم «إجابة AI غير رسمية»)، معادلات KaTeX، صور الأسئلة، امتحان سريع، دفتر الأخطاء،
الشات (القائمة والكود والمحادثة والإرسال)، الدخول والتسجيل والخروج، عن ذاكر.

لسه على الكود القديم: الامتحانات الكاملة، تحليلي، مراجعة الليلة، خطتي، وضع التركيز، شرح الفيديوهات،
الأخبار، لوحة الإدارة، وميديا ومجموعات الشات وزيكا.

## التشغيل

```bash
cd react
npm install
npm run dev          # vite على 5173 — الـAPI مش موجود هنا، استخدم الـpreview للداتا
```

## البناء والنشر

```bash
node react/scripts/build.mjs
npx wrangler@3 pages deploy react/dist --project-name=zaker-react --branch=main --no-bundle --commit-dirty=true
```

`scripts/build.mjs` بيعمل `vite build`، وبينسخ `web/figures` و`web/logo` و`web/fonts` و`web/katex` جوه `dist`،
وبيحط `api/_worker.js` في جذر `dist` (وضع Pages المتقدّم). فالصور والخطوط بتفضل نسخة واحدة في الريبو.

## البيئة على مشروع Pages

`TURSO_URL`, `TURSO_TOKEN`, `SESSION_SECRET` (لسه مشتركين مع نفس قاعدة البيانات، فالحسابات حقيقية —
استخدم حسابات تجريبية باسم واضح وامسحها بعد الاستخدام).

## الملفات

```
react/
  index.html            نقطة الدخول (RTL، خطوط، meta)
  src/main.jsx          HashRouter
  src/App.jsx           الشل: هيدر، تبويبات، انتقالات Framer
  src/lib/api.js        كل نداءات الـAPI
  src/lib/store.js      الجلسة، الثيم، تقدّم الطالب (localStorage)
  src/lib/chat.js       نداءات الشات
  src/components/       الأيقونات، البطاقات، MathText (KaTeX)
  src/pages/            الرئيسية، المواد، المادة، الحل، السريع، دفتر الأخطاء، الشات، أدوات، الحساب، عن
  scripts/build.mjs     بناء dist للنشر
```

التبويبات الحالية: الرئيسية، المواد، الشات، أدوات، حسابك.
