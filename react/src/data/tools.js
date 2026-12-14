// Live tools hub: groups, tiles, icons and copy extracted from the live DOM (docs/parity).
export const toolsHello = { h: "الأدوات", s: "تركيز وتدريب ومراجعة وخطة، كل أداة في مكانها" }

export const toolGroups = [
  {
    "t": "المذاكرة",
    "items": [
      {
        "t": "وضع التركيز",
        "d": "جولات 3 أو 5 أو 8 أسئلة + مؤقت 25 دقيقة",
        "go": "#/focus",
        "c": "#0e4a5a",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><circle cx=\"12\" cy=\"12\" r=\"8.2\"></circle><circle cx=\"12\" cy=\"12\" r=\"2.6\" fill=\"currentColor\" stroke=\"none\"></circle></svg>",
        "to": null
      },
      {
        "t": "مش عارف تبدأ؟",
        "d": "خطوة أولى صغيرة في دقيقتين",
        "go": "#/start",
        "c": "#c8962a",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><path d=\"M13.5 3 6 13.5h4.5L10 21l7.5-10.5H13z\"></path></svg>",
        "to": null
      },
      {
        "t": "تنبيهات المذاكرة",
        "d": "يناديك باسمك في المواعيد اللي تختارها",
        "go": "#/remind",
        "c": "#a25b3a",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><path d=\"M6.5 16.5v-5a5.5 5.5 0 0 1 11 0v5l1.5 2H5z\"></path><path d=\"M10 20.5a2 2 0 0 0 4 0\"></path></svg>",
        "to": null
      }
    ]
  },
  {
    "t": "التدريب",
    "items": [
      {
        "t": "اختبار سريع",
        "d": "10 أسئلة · 30 ثانية للسؤال · درجة ومراجعة",
        "go": "#/quick",
        "c": "#c8962a",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><circle cx=\"12\" cy=\"13.5\" r=\"7.5\"></circle><path d=\"M12 9.5v4.5l3 2M9 2.5h6\"></path></svg>",
        "to": "/quick"
      },
      {
        "t": "امتحان الجمعة",
        "d": "نفس الامتحان لكل الطلاب، 8 بالليل",
        "go": "#/friday",
        "c": "#c8962a",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><rect x=\"4.5\" y=\"3.5\" width=\"15\" height=\"17\" rx=\"2.4\"></rect><path d=\"M8 8h8M8 12h5\"></path><circle cx=\"15.6\" cy=\"16.4\" r=\"2.4\"></circle></svg>",
        "to": null
      },
      {
        "t": "امتحان تجريبي",
        "d": "25 سؤال بوقت، وتحليل أضعف الدروس",
        "go": "#/exam",
        "c": "#0e4a5a",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><rect x=\"4.5\" y=\"3.5\" width=\"15\" height=\"17\" rx=\"2.4\"></rect><path d=\"M8 8h8M8 12h5\"></path><circle cx=\"15.6\" cy=\"16.4\" r=\"2.4\"></circle></svg>",
        "to": null
      },
      {
        "t": "جولة من كل المواد",
        "d": "30 سؤال متنوّع، 45 دقيقة",
        "go": "#/mixed",
        "c": "#3f8f87",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"4\"></rect><circle cx=\"9\" cy=\"9\" r=\"1.2\" fill=\"currentColor\"></circle><circle cx=\"15\" cy=\"15\" r=\"1.2\" fill=\"currentColor\"></circle><circle cx=\"15\" cy=\"9\" r=\"1.2\" fill=\"currentColor\"></circle><circle cx=\"9\" cy=\"15\" r=\"1.2\" fill=\"currentColor\"></circle></svg>",
        "to": null
      },
      {
        "t": "امتحانات سابقة",
        "d": "أسئلة امتحانات حقيقية بالسنة",
        "go": "#/past",
        "c": "#6b5b8a",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><path d=\"M5 5.5h6.5a2.5 2.5 0 0 1 2.5 2.5V19a2 2 0 0 0-2-2H5z\"></path><path d=\"M19 5.5h-6.5A2.5 2.5 0 0 0 10 8v11\"></path></svg>",
        "to": null
      },
      {
        "t": "أخبار الوزارة",
        "d": "إعلانات رسمية تخص المذاكرة",
        "go": "#/news",
        "c": "#0e4a5a",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><path d=\"M6.5 16.5v-5a5.5 5.5 0 0 1 11 0v5l1.5 2H5z\"></path><path d=\"M10 20.5a2 2 0 0 0 4 0\"></path></svg>",
        "to": null
      },
      {
        "t": "بنك الأسئلة",
        "d": "أسئلة كتب الوزارة والامتحانات",
        "go": "#/bank",
        "c": "#2b7a58",
        "off": false,
        "st": {
          "cls": "drf",
          "t": "مسودة"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><rect x=\"4.5\" y=\"3.5\" width=\"15\" height=\"17\" rx=\"2.4\"></rect><path d=\"M8 8h8M8 12h5\"></path><circle cx=\"15.6\" cy=\"16.4\" r=\"2.4\"></circle></svg>",
        "to": null
      },
      {
        "t": "تحدّي 60 ثانية",
        "d": "أقصى عدد صح في دقيقة",
        "go": "#/chal",
        "c": "#c8962a",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><circle cx=\"12\" cy=\"13.5\" r=\"7.5\"></circle><path d=\"M12 9.5v4.5l3 2M9 2.5h6\"></path></svg>",
        "to": null
      }
    ]
  },
  {
    "t": "المراجعة",
    "items": [
      {
        "t": "أضعف الفصول",
        "d": "الدروس اللي نسبتك فيها أقل",
        "go": "#/weak",
        "c": "#d2452f",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><rect x=\"4\" y=\"4\" width=\"6.5\" height=\"6.5\" rx=\"1.6\"></rect><rect x=\"13.5\" y=\"4\" width=\"6.5\" height=\"6.5\" rx=\"1.6\"></rect><rect x=\"4\" y=\"13.5\" width=\"6.5\" height=\"6.5\" rx=\"1.6\"></rect><rect x=\"13.5\" y=\"13.5\" width=\"6.5\" height=\"6.5\" rx=\"1.6\"></rect></svg>",
        "to": null
      },
      {
        "t": "دفتر الغلطات",
        "d": "كل سؤال غلطت فيه في ورقة واحدة",
        "go": "#/notebook",
        "c": "#d2452f",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><path d=\"M5 5.5h6.5a2.5 2.5 0 0 1 2.5 2.5V19a2 2 0 0 0-2-2H5z\"></path><path d=\"M19 5.5h-6.5A2.5 2.5 0 0 0 10 8v11\"></path></svg>",
        "to": "/notebook"
      },
      {
        "t": "مراجعة ليلة الامتحان",
        "d": "غلطاتك مرتبة من أضعف درس",
        "go": "#/night",
        "c": "#4a4a6a",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><path d=\"M20 14.5A8 8 0 0 1 9.5 4a8.2 8.2 0 1 0 10.5 10.5z\"></path></svg>",
        "to": null
      },
      {
        "t": "خريطة الوزارة",
        "d": "كل درس وحجمه في البنك ومستواك",
        "go": "#/map",
        "c": "#3f8f87",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><path d=\"M4 6.5 9.5 4l5 2.5L20 4v13.5L14.5 20l-5-2.5L4 20z\"></path><path d=\"M9.5 4v13.5M14.5 6.5V20\"></path></svg>",
        "to": null
      }
    ]
  },
  {
    "t": "التخطيط",
    "items": [
      {
        "t": "خطتي",
        "d": "مهام يومية لحد الامتحان",
        "go": "#/plan",
        "c": "#0e4a5a",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><rect x=\"4\" y=\"5.5\" width=\"16\" height=\"14.5\" rx=\"2.4\"></rect><path d=\"M4 10h16M8.5 3.5v4M15.5 3.5v4\"></path></svg>",
        "to": null
      },
      {
        "t": "خطة كاملة تلقائي",
        "d": "موادك ومواعيد امتحاناتك ووقتك",
        "go": "#/auto",
        "c": "#3f8f87",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><rect x=\"4\" y=\"5.5\" width=\"16\" height=\"14.5\" rx=\"2.4\"></rect><path d=\"M4 10h16M8.5 3.5v4M15.5 3.5v4\"></path></svg>",
        "to": null
      },
      {
        "t": "جدولي بالصوت",
        "d": "اتكلم وهو يرتب الجدول",
        "go": "#/voice",
        "c": "#a25b3a",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><rect x=\"9\" y=\"3.5\" width=\"6\" height=\"10\" rx=\"3\"></rect><path d=\"M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3\"></path></svg>",
        "to": null
      },
      {
        "t": "مدرّبي",
        "d": "مساعد بيفهم خطتك ويرتبها معاك",
        "go": "#/coach",
        "c": "#6b5b8a",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><path d=\"M4 5.5h16v10H9l-5 4z\"></path><path d=\"M8.5 10.5h7\"></path></svg>",
        "to": null
      },
      {
        "t": "قبل وبعد",
        "d": "مستواك أول ما بدأت ومستواك دلوقتي",
        "go": "#/growth",
        "c": "#2b7a58",
        "off": false,
        "st": {
          "cls": "ok",
          "t": "متاح"
        },
        "svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><path d=\"M4 19h16M7 19v-6M12 19V7M17 19v-9\"></path></svg>",
        "to": null
      }
    ]
  }
]
