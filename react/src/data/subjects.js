const subjectGroups = [
  {
    "t": "مواد كل الشعب",
    "list": [
      "عربي",
      "إنجليزي"
    ]
  },
  {
    "t": "علمي علوم",
    "list": [
      "أحياء",
      "جيولوجيا"
    ]
  },
  {
    "t": "علمي رياضة",
    "list": [
      "الرياضيات البحتة",
      "الرياضيات التطبيقية"
    ]
  },
  {
    "t": "علمي علوم ورياضة",
    "list": [
      "فيزياء",
      "كيمياء"
    ]
  },
  {
    "t": "أدبي",
    "list": [
      "تاريخ",
      "جغرافيا",
      "الفلسفة والمنطق",
      "علم النفس والاجتماع",
      "إحصاء"
    ]
  },
  {
    "t": "لغة أجنبية تانية",
    "list": [
      "فرنساوي",
      "ألماني",
      "إيطالي",
      "إسباني"
    ]
  },
  {
    "t": "مواد تانية",
    "list": [
      "التربية الدينية الإسلامية",
      "التربية الدينية المسيحية",
      "الاقتصاد",
      "التربية الوطنية"
    ]
  }
]

const subjectIcons = {
  "عربي": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M64 12l24 24-42 42-28 8 8-28z\"></path><path d=\"M50 34l16 16\"></path><path d=\"M22 78l10 10\"></path></svg>",
  "إنجليزي": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M50 28C42 22 32 20 16 20v50c16 0 26 2 34 8 8-6 18-8 34-8V20c-16 0-26 2-34 8z\"></path><path d=\"M50 28v50\"></path></svg>",
  "أحياء": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M18 82C14 40 40 14 86 14c0 46-26 72-62 66\"></path><path d=\"M18 82C34 58 52 42 70 30\"></path></svg>",
  "جيولوجيا": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M6 84L36 30l16 26 14-18 28 46z\"></path><path d=\"M6 84h88M22 72h26M56 72h26\"></path></svg>",
  "الرياضيات البحتة": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 12v76h76\"></path><path d=\"M24 74c16 0 18-48 34-48s14 32 26 32\"></path><circle cx=\"58\" cy=\"26\" r=\"6\" fill=\"currentColor\" stroke=\"none\"></circle></svg>",
  "الرياضيات التطبيقية": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M12 88h76L12 26z\"></path><path d=\"M28 76h26\"></path><path d=\"M60 76l8-12\"></path></svg>",
  "فيزياء": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\"><ellipse cx=\"50\" cy=\"50\" rx=\"42\" ry=\"16\"></ellipse><ellipse cx=\"50\" cy=\"50\" rx=\"42\" ry=\"16\" transform=\"rotate(60 50 50)\"></ellipse><ellipse cx=\"50\" cy=\"50\" rx=\"42\" ry=\"16\" transform=\"rotate(120 50 50)\"></ellipse><circle cx=\"50\" cy=\"50\" r=\"7\" fill=\"currentColor\"></circle></svg>",
  "كيمياء": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M38 14h24M42 14v26L16 84a6 6 0 0 0 5 9h58a6 6 0 0 0 5-9L58 40V14\"></path><path d=\"M28 66h44\"></path></svg>",
  "تاريخ": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M10 34L50 12l40 22z\"></path><path d=\"M22 44v34M42 44v34M62 44v34M82 44v34M12 88h76\"></path></svg>",
  "جغرافيا": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5.5\" stroke-linecap=\"round\"><circle cx=\"50\" cy=\"50\" r=\"36\"></circle><path d=\"M14 50h72\"></path><path d=\"M50 14c11 11 17 23 17 36s-6 25-17 36c-11-11-17-23-17-36s6-25 17-36z\"></path></svg>",
  "الفلسفة والمنطق": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M36 58a14 14 0 0 1-2-27 17 17 0 0 1 31-6 14 14 0 0 1 3 27\"></path><path d=\"M34 58h30\"></path><circle cx=\"30\" cy=\"74\" r=\"5\"></circle><circle cx=\"22\" cy=\"88\" r=\"3.5\"></circle></svg>",
  "علم النفس والاجتماع": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M46 16c-9 0-16 6-16 14-9 2-14 8-14 16 0 6 3 11 8 14-1 9 6 16 15 16 4 0 7-1 10-3V16z\"></path><path d=\"M58 16c9 0 16 6 16 14 9 2 14 8 14 16 0 6-3 11-8 14 1 9-6 16-15 16-4 0-7-1-10-3V16z\"></path></svg>",
  "إحصاء": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 12v76h76\"></path><path d=\"M32 76V50M52 76V30M72 76V58\"></path></svg>",
  "فرنساوي": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linejoin=\"round\"><rect x=\"16\" y=\"26\" width=\"68\" height=\"48\" rx=\"8\"></rect><path d=\"M39 26v48M61 26v48\"></path></svg>",
  "ألماني": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linejoin=\"round\"><rect x=\"16\" y=\"26\" width=\"68\" height=\"48\" rx=\"8\"></rect><path d=\"M16 42h68M16 58h68\"></path></svg>",
  "إيطالي": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linejoin=\"round\"><rect x=\"16\" y=\"26\" width=\"68\" height=\"48\" rx=\"8\"></rect><path d=\"M39 26v48M61 26v48\"></path><rect x=\"39\" y=\"26\" width=\"22\" height=\"48\" fill=\"currentColor\" stroke=\"none\" opacity=\".85\"></rect></svg>",
  "إسباني": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linejoin=\"round\"><rect x=\"16\" y=\"26\" width=\"68\" height=\"48\" rx=\"8\"></rect><path d=\"M16 44h68M16 56h68\"></path><circle cx=\"32\" cy=\"50\" r=\"6\" fill=\"currentColor\" stroke=\"none\"></circle></svg>",
  "التربية الدينية الإسلامية": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M50 28C42 22 32 20 16 20v50c16 0 26 2 34 8 8-6 18-8 34-8V20c-16 0-26 2-34 8z\"></path><path d=\"M50 28v50\"></path></svg>",
  "التربية الدينية المسيحية": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M50 28C42 22 32 20 16 20v50c16 0 26 2 34 8 8-6 18-8 34-8V20c-16 0-26 2-34 8z\"></path><path d=\"M50 28v50\"></path></svg>",
  "الاقتصاد": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 12v76h76\"></path><path d=\"M32 76V50M52 76V30M72 76V58\"></path></svg>",
  "التربية الوطنية": "<svg viewBox=\"0 0 100 100\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M10 34L50 12l40 22z\"></path><path d=\"M22 44v34M42 44v34M62 44v34M82 44v34M12 88h76\"></path></svg>"
}

export { subjectGroups, subjectIcons }
