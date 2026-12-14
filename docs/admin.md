# لوحة الإدارة (14 ديسمبر 2026)

لوحة تحكم على مسار منفصل `/admin`، محمية بدور **أدمن** بس. عربي RTL، نهاري وليلي،
بنفس هوية ذاكر (ورق كريمي، تيل، ذهبي). الكود في `api/_worker.js` (قسم «لوحة الإدارة»)
و`web/admin.html` + `web/adm/app.css` + `web/adm/app.js`.

## مين يقدر يدخل

- الدور في `adm_users.role` = `admin`.
- صاحب المنصة (إيميله في `ADM_OWNER_SHA` كـSHA-256، مش الإيميل نفسه) بيتحسب أدمن دايمًا،
  وبياخد شارة **المؤسس** تلقائيًا أول ما يفتح اللوحة — من غير أي خطوة يدوية.
- `OWNER_EMAILS` في البيئة (فاصلة بينهم) بيضيف أصحاب تانيين لو احتاج.
- `ADMIN_CLAIM=1` في بيئة المعاينة بس: أول حساب يفتح اللوحة وأدمن مفيش ولا واحد، بياخد الدور.
  **متسيبهاش متسجّلة في الإنتاج.**

## الجداول (بتتعمل لوحدها في `admEnsure`)

| الجدول | فيه إيه |
|---|---|
| `adm_users` | دور كل حساب (`student/teacher/mod/admin`)، الشارات، الكتم، الحظر، ملاحظة داخلية |
| `adm_log` | سجل التعديلات: مين عمل إيه، على مين، إمتى |
| `adm_announce` | الإعلانات (بانر للطلبة) مع تشغيل/إيقاف ومدة |
| `adm_room` | قفل أي ساحة/مجموعة، والرسالة المثبتة |

وبيزوّد أعمدة ناقصة في `chat_reports` (`resolved_by`، `resolved_at`، `decision`) بـ`ALTER`
متكرر آمن، فمفيش migration يدوي.

## الإنفاذ (أهم جزء)

`admGate` ميدل وير على `/api` بيشتغل **قبل** `/api/chat/send` و`/api/chat/thread`:

- حساب `banned = 1` → 403 `{error:"banned"}` ومش بيقدر يكتب في أي مكان.
- `muted_until > now` → 403 `{error:"muted"}` برسالة فيها وقت فك الكتم.
- ساحة `adm_room.closed = 1` → 403 `{error:"room_closed"}`.

الكتم بيتكتب كمان في `chat_guard.muted_until` بتاع فرع الشات، عشان رسالة «مكتوم» تظهر
بنفس صياغتهم جوه الساحة. أي حاجة تفشل في الميدل وير بتعدّي عادي (`next()`)، فمفيش خطر
إن اللوحة تقفل الشات لو فيها مشكلة.

## الـAPI

كلها تحت `/api/admin` وكلها بترفض بـ401/403 لو مش أدمن:

`me` · `overview` · `users?q=&role=` · `user?id=` · `threads` · `messages?thread=&q=` ·
`reports?state=open|all` · `log?limit=` · `announce` · `badges`

وبتكتب بـPOST على: `user` (`role`/`badge`/`mute`/`ban`/`note`/`delete`) · `message`
(`delete`/`pin`/`unpin`) · `thread` (`close`/`open`) · `report` (`ignore`/`delete`/`mute`/`ban`) ·
`announce` (`create`/`toggle`/`delete`).

## اللي الشات بيقراه (مفتوح، من غير تسجيل)

- `GET /api/badges?us=a,b,c` أو `?ids=...` → `{people:[{id,uname,role,badges}]}` — للشارات جنب الاسم.
- `GET /api/announce` → `{items:[{id,body,kind}]}` — البانر النشط دلوقتي.

الاتنين لسه محتاجين سطر واحد في واجهة الشات يعرضهم (اسم + شارة، وشريط الإعلان فوق الساحة).

## الفرع والنشر

`admin` فرع منفصل، مبني على `accounts`، ومش بيلمس ملفات الشات (`zk-chat-*.js`, `index.html`, `sw.js`).
النشر زي المعتاد:

```bash
node build.mjs
npx -y wrangler@3 pages deploy dist --project-name=zaker-eg --branch=admin
```
