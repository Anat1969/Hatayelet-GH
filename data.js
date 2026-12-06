// נתוני המקור של המשימה. נאספו מקנבה, מדרייב ומג'ימייל ב-04.12.2026.
// k: fact = עובדה ממסמך, interp = פרשנות שלנו, assume = הנחה לאימות.
window.SEED = {
  version: 6,
  meta: {
    title: "הפתחים בחומת החולות",
    place: "טיילת משה דיין, אשדוד",
    owner: "אדריכלית העיר, מנהל הנדסה",
    mandate: "משימת מנכ\"ל העירייה: סגירת חמשת הפתחים בחומת החולות לאורך הטיילת.",
    quote: "טיילת ניצבת, לא פונה אל הגלים. הים מחכה.",
    vision: "מטיילת של מעבר לטיילת של שהייה.",
    goal: "מחסום תפעולי לחול, וחיבור ויזואלי עם הים.",
    decision: [
      "אישור המשך: מעמדה בודדת לרצף של חמש עמדות באותה שפה עיצובית.",
      "בחירה בין שתי חלופות: עמדת דגל בפתח 1, או רצף פשוט שסוגר את כל החמישה.",
      "שיפוץ החומה הקיימת לפני ההרכבה, באחריות אגף נטיעות ותחזוקה."
    ]
  },

  statuses: {
    done:    { label: "בוצע",              color: "#4F8A5B" },
    design:  { label: "בתכנון, יש הצעה",    color: "#C98A2B" },
    planned: { label: "מתוכנן",             color: "#5B7A99" },
    open:    { label: "פתוח, אין פתרון",    color: "#B5543C" }
  },

  // קו החומה על תמונת הלוויין, מדרום לצפון. דויק ידנית על ידי אדריכלית העיר ב-06.12.2026.
  wall: [[31.801046,34.636384],[31.801561,34.636205],[31.801733,34.636184],[31.802033,34.636143],[31.80218,34.636187],[31.802552,34.636344],[31.802974,34.636636],[31.803376,34.636914],[31.803834,34.637229],[31.804207,34.637491],[31.804553,34.637724]],
  geoEdited: "2026-12-06",

  // מחשבון חלופות: הפתרון שנבחר לכל פתח. ברירת המחדל היא התכנון הנוכחי.
  calc: { 1: "musicians", 2: "pilot", 3: "gallery", 4: "pilot", 5: "artwall" },
  wallRepairPerM: 300,

  openings: [
    { id: 1, width: 6, lat: 31.801203, lng: 34.636329, photo: "assets/img/opening-1.jpg",
      status: "design", solution: "musicians", parts: ["musicians", "light"], quote: "q1",
      name: "שער השקיעה", title: "שער השקיעה",
      after: "assets/img/render-frame.jpg",
      rec: "מסגרת קורטן של 6 מ' מול השקיעה: במה לנגני רחוב ולקהל, עם חיתוכי לייזר וספסל בטון.",
      ideas: ["ערב נגינה קבוע בשקיעה, יחד עם מחלקת התרבות.", "תאורת ירח שמאירה את הבמה בערב.", "לוח קורטן עם שמות הנגנים שהופיעו בו."],
      now: "פתח רחב, חול נכנס לטיילת. עצים בצד הצפוני.",
      plan: "מסגרת פלדה וקורטן 6 על 2.5 מ', חיתוכי לייזר, ספסל בטון ויסודות.",
      cost: 212400, costNote: "הצעת אל-בר מסגריה, 03.12.2026, כולל מע\"מ",
      owner: "החברה העירונית לפיתוח אשדוד",
      next: "החלטה על הזמנת עבודה. החומה, הריצוף ועבודות העפר לא כלולים בהצעה.",
      k: "assume", kNote: "שיוך ההצעה לפתח 1 מבוסס על התאמת האורך (6 מ'). לאמת." },
    { id: 2, width: 3, lat: 31.8017, lng: 34.636188, photo: "assets/img/opening-2.jpg",
      status: "done", solution: "pilot", parts: ["balcony", "bench", "painting"], quote: "q0",
      name: "פינת הצייר", title: "פינת הצייר",
      after: "assets/img/pilot-painting.jpg",
      rec: "הפיילוט: מרפסת קורטן, ספסל בטון ומתקן ציור עם גריד. מלמד להתבונן בנוף ולצייר אותו.",
      ideas: ["ערכות ציור להשאלה, בשיתוף אומני אשדוד.", "תצוגה מתחלפת של ציורי הים לאורך החומה.", "סדנת ציור חודשית מול השקיעה."],
      now: "הוצבו מסגרת קורטן, ספסל בטון ומתקן ציור עם גריד.",
      plan: "פיילוט שהושלם. מזמין ציירים לצייר את הים ולהציג לאורך הטיילת.",
      cost: null, costNote: "עלות הפיילוט לא נמצאה במקורות",
      owner: "מנהל הנדסה",
      next: "הפעלה עם \"אומני אשדוד\": שלט הדרכה, ערכות ציור ואירוע פתיחה.",
      k: "assume", kNote: "הפיילוט הושלם (עובדה, מסמך 07.10.2026). המיקום בפתח 2 הוא הנחה לאימות." },
    { id: 3, width: 22, lat: 31.802218, lng: 34.636203, photo: "assets/img/opening-3.jpg",
      status: "planned", solution: "gallery", parts: ["frame", "laser"], quote: null,
      name: "גלריית הנוף", title: "גלריית הנוף",
      after: "assets/img/frame-laser.jpg",
      rec: "רצף של 22 מ' עם מסגרות נוף וחיתוכי לייזר לסירוגין. הולכים לאורכו ורואים את הים מתחלף, כמו בגלריה.",
      ideas: ["כל מסגרת בגובה ובזווית אחרת, לפי נקודת מבט.", "חיתוכי לייזר עם רישום של הנמל, החוף והעיר.", "תאורת ירח בקצה הרצף, נקודת מפגש בערב."],
      now: "הפתח הארוך: 22 מ' בלי חומה, ליד עמוד תאורה.",
      plan: "רצף מסגרות נוף וחיתוכי לייזר לסירוגין, ביחידות של 3 מ'.",
      cost: 72000, costNote: "אומדן: 8 יחידות של 3 מ', מסגרת (10,000 ₪) ולייזר (8,000 ₪) לסירוגין",
      owner: "מסגריית אילן ברוך (אומדן)",
      next: "תכנון מפורט ובחירת חומר: פלדה רגילה מול קורטן.",
      k: "interp", kNote: "8 יחידות של 3 מ' באומדן תואמות פתח של 22 מ'. פרשנות שלנו." },
    { id: 4, width: 3, lat: 31.802784, lng: 34.636505, photo: "assets/img/opening-4.jpg",
      status: "planned", solution: "pilot", parts: ["balcony", "bench"], quote: null,
      name: "מרפסת הקשב", title: "מרפסת הקשב",
      after: "assets/img/sim-bench.jpg",
      rec: "שכפול הפיילוט בגרסה שקטה: מרפסת וספסל מול הים, בלי מתקן. מקום לעצור ולהקשיב לגלים.",
      ideas: ["צינור אקוסטי שמגביר את קול הגלים.", "ספסל דו צדדי: גב לטיילת או גב לים.", "שלט קצר: \"דקה של ים\"."],
      now: "פתח צר, חול נכנס לשביל האופניים.",
      plan: "שכפול הפיילוט בגרסה שקטה: מרפסת קורטן וספסל בטון.",
      cost: null, costNote: "לפי עלות הפיילוט, שעדיין לא נמצאה",
      owner: "מסגריית אילן ברוך (אומדן)",
      next: "לקבל את עלות הפיילוט ולהזמין שכפול.",
      k: "assume", kNote: "שיוך הפתרון לפתח הוא הצעה לדיון." },
    { id: 5, width: 3, lat: 31.803271, lng: 34.636841, photo: "assets/img/opening-5.jpg",
      status: "open", solution: "artwall", parts: ["tiles"], quote: null,
      name: "קיר האמנים", title: "קיר האמנים",
      after: "assets/img/tiles-painted.jpg",
      rec: "במקום הקיר הזמני עם הגרפיטי: מחסום בטון עם אריחים מצוירים, שהקהילה מציירת ומחליפה.",
      ideas: ["תחרות ציור לבני נוער, והזוכים על האריחים.", "החלפת האריחים פעם בשנה.", "שילוב הגרפיטי הקיים כרקע מוסדר."],
      now: "סגור זמנית בקיר לבן עם גרפיטי.",
      plan: "מחסום בטון עם אריחים מצוירים במקום הקיר הזמני.",
      cost: 13000, costNote: "אומדן: מחסום ומסגרת 8,000 ₪ ו-50 אריחים × 100 ₪",
      owner: "טרם נקבע",
      next: "החלפת הקיר הזמני. לבחור את האמנים הראשונים.",
      k: "assume", kNote: "שיוך הפתרון לפתח הוא הצעה לדיון." }
  ],

  // price: עלות לפתח. fixed = סכום קבוע, perM = לפי יחידות של unitM מטר.
  solutions: [
    { id: "painting", name: "עמדת ציור", sense: "ראייה, יצירה", level: "פעיל",
      img: "assets/img/pilot-painting.jpg", closes: true, price: { fixed: 8000 }, priceText: "8,000 ₪ ליחידה",
      text: "מסגרת עם גריד, שלישים או חתך זהב. מלמדת להתבונן בנוף." },
    { id: "musicians", name: "עמדת נגני רחוב", sense: "שמיעה", level: "פעיל",
      img: "assets/img/render-frame.jpg", closes: true, price: { fixed: 212400 }, priceText: "212,400 ₪ (הצעה בפועל)",
      text: "מסגרת קורטן 6 מ' מול השקיעה. במה לנגנים ולקהל." },
    { id: "balcony", name: "מרפסת קורטן", sense: "שהייה", level: "פסיבי",
      img: "assets/img/sim-balcony.jpg", closes: true, price: { perM: 10000, unitM: 3 }, priceText: "10,000 ₪ ל-3 מ'",
      text: "מחסום חול פריק שהוא גם מרפסת אל הים." },
    { id: "frame", name: "מסגרת נוף", sense: "ראייה", level: "פסיבי",
      img: "assets/img/frame-view.jpg", closes: true, price: { fixed: 10000 }, priceText: "10,000 ₪ ליחידה",
      text: "ממסגרת את הים. נקודת עצירה וצילום." },
    { id: "laser", name: "חיתוך לייזר", sense: "ראייה", level: "ביניים",
      img: "assets/img/frame-laser.jpg", closes: true, price: { fixed: 8000 }, priceText: "8,000 ₪ ליחידה",
      text: "רישום קבוע על הנוף, נראה דרך הפלדה." },
    { id: "light", name: "תאורת ירח", sense: "תאורה", level: "אווירה",
      img: "assets/img/moon-light.jpg", price: { fixed: 11000 }, priceText: "11,000 ₪",
      text: "גוף תאורה סולרי, 16 גוונים. אירוע בערב." },
    { id: "bench", name: "ספסל בטון", sense: "שהייה", level: "ריהוט",
      img: "assets/img/bench-product.jpg", price: { fixed: 4000 }, priceText: "4,000 ₪",
      text: "קו נקי, ישיבה דו צדדית, ממשיך את קו החומה." },
    { id: "tiles", name: "אריחי חומה מצוירים", sense: "ראייה", level: "חידוש",
      img: "assets/img/tiles-painted.jpg", price: { fixed: 5000 }, priceText: "100 ₪ לאריח",
      text: "נגיעה מחודשת בחומה הקיימת: ציור ים בתוך המסגרות." },
    // שילובים למחשבון בלבד (לא כרטיס ברכיבים)
    { id: "gallery", name: "גלריית נוף: מסגרות ולייזר", calcOnly: true, closes: true, price: { perM: 9000, unitM: 3 },
      priceText: "כ-9,000 ₪ ל-3 מ'", text: "מסגרות נוף וחיתוכי לייזר לסירוגין." },
    { id: "artwall", name: "קיר אמנים: אריחים מצוירים", calcOnly: true, closes: true, price: { fixed: 13000 },
      priceText: "13,000 ₪", text: "מחסום בטון עם אריחים מצוירים." },
    // אפשרות למחשבון בלבד: שכפול הפיילוט. המחיר נלקח מהצעה 1 ברגע שהסכום שלה מוזן.
    { id: "pilot", name: "הפיילוט: מרפסת, ספסל וציור", calcOnly: true, closes: true, price: { quote: "q0", maxW: 3 },
      priceText: "לפי סכום הפיילוט", text: "מרפסת, ספסל ואלמנט ציור, כמו בפתח 2." }
  ],

  budget: {
    estimate: [
      { item: "שיפוץ החומה הקיימת", detail: "סיור עם יוסי סבן", vendor: "אגף נטיעות", qty: 37, unit: 300, total: 11100 },
      { item: "אריחי חומה מצוירים", detail: "", vendor: "", qty: 50, unit: 100, total: 5000 },
      { item: "מרפסת", detail: "יחידה של 3 מ', פלדה רגילה", vendor: "מסגריית אילן ברוך", qty: 8, unit: 10000, total: 80000 },
      { item: "מתקן ציור", detail: "שלושה גרידים שונים", vendor: "מסגריית אילן ברוך", qty: 5, unit: 8000, total: 40000 },
      { item: "מסגרת נוף", detail: "מסגרת סלפי", vendor: "מסגריית אילן ברוך", qty: 3, unit: 10000, total: 30000 },
      { item: "ספסלים", detail: "בטון מסובב, מק\"ט 1433", vendor: "אריכא", qty: 5, unit: 4000, total: 20000 },
      { item: "גוף תאורה \"ירח\"", detail: "", vendor: "טופולד", qty: 1, unit: 11000, total: 11000 }
    ],
    estimateTotal: 197100,
    estimateSource: "מצגת \"משימה – הטיילת\", קנבה, 2025",
    // הצעה אחת לכל פתח, לפי סדר הביצוע. שלב א מומש, שלב ב מוצע.
    quotes: [
      { id: "q0", stage: 1, status: "done", date: "2026-07-19", opening: 2,
        vendor: "החברה העירונית לפיתוח אשדוד (חפ\"א), ביצוע",
        to: "עיריית אשדוד",
        item: "פיילוט: תיקון החומה וריצוף (קבלן בטון), מרפסת קורטן (מסגריית אילן ברוך, אל-בר), ספסל בטון (אריכא) ואלמנט ציור",
        excl: "", amount: null, vat: true, k: "fact",
        note: "ההצעה מומשה והפיילוט הותקן ביולי 2026. הסכום לא נמצא במקורות.",
        url: "https://mail.google.com/mail/#all/19f79a49f7990d37" },
      { id: "q1", stage: 2, status: "proposed", date: "2026-12-03", vendor: "אל-בר מסגריה (אשדוד) בע\"מ",
        to: "החברה העירונית לפיתוח אשדוד",
        item: "מיצב אמנותי פלדה ובטון: קונסטרוקציה 6×2.5 מ', קורטן וחיתוכי לייזר, יסודות, ספסל בטון ואישורים",
        excl: "תיקון חומה, ריצוף ועבודות עפר", amount: 212400, vat: true, opening: 1,
        url: "https://drive.google.com/file/d/1GSRUHLVVYXkpe1ypw8-A638qj8I3RriT/view" }
    ],
    tabar: "שוריין תב\"ר ייעודי להמשך. הסכום לא נמצא במקורות."
  },

  timeline: [
    { date: "2025-02-17", title: "סרטון חזון \"אם היה אפשר...\"", text: "הטיילת כטריבונה אל הים.", status: "done", k: "fact" },
    { date: "2025-02-22", title: "רעיון מתקני הציור", text: "עמדות ציור שגם סוגרות את הפרצות.", status: "done", k: "fact" },
    { date: "2025-02-23", title: "\"הטיילת – תוכנית פרקטית\" לאילן בן-עדי", text: "מחסום זמני, נייד ומודולרי, שמזמין לפעולה.", status: "done", k: "fact" },
    { date: "2025-02-24", title: "תשובת אילן בן-עדי", text: "\"קודם השלמת רצף החומה. אני רוצה כבר לקבל החלטה.\"", status: "done", k: "fact" },
    { date: "2025-05-20", title: "מצגת \"משימה – הטיילת\"", text: "מיפוי חמשת הפתחים ואומדן של 197,100 ₪.", status: "done", k: "fact" },
    { date: "2025-07-17", title: "מצגת \"הטיילת – סופי\"", text: "גרסה מעודכנת של הקונספט והמתקנים.", status: "done", k: "fact" },
    { date: "2026-09-01", title: "עמדת הציור הושלמה", text: "פיילוט ראשון בשטח. המועד המדויק לאימות.", status: "done", k: "assume" },
    { date: "2026-10-07", title: "מסמך \"מטיילת של מעבר לטיילת של שהייה\"", text: "שוריין תב\"ר. בעלי מקצוע זמינים.", status: "done", k: "fact" },
    { date: "2026-12-03", title: "הצעת מחיר אל-בר", text: "212,400 ₪ כולל מע\"מ לעמדת הנגנים.", status: "done", k: "fact" },
    { date: "2026-12-15", title: "הצגה לראש העיר", text: "החלטה על המשך ותקציב.", status: "planned", k: "assume" },
    { date: "2027-03-01", title: "שיפוץ החומה והרכבת העמדה השנייה", text: "יעד מוצע.", status: "planned", k: "assume" }
  ],

  materials: [
    { id: "m1", type: "canva", thumb: "assets/img/th/m1.jpg", title: "הפתחים בחומת החולות, מצגת 5 שקפים", url: "https://www.canva.com/d/7v0okc8dPE4ap6_", date: "2026-09-01" },
    { id: "m2", type: "canva", title: "מסמך: מטיילת של מעבר לטיילת של שהייה", url: "https://www.canva.com/d/27EXtAgF0HV0dl_", date: "2026-10-07" },
    { id: "m3", type: "canva", thumb: "assets/img/th/m3.jpg", title: "מצגת: משימה – הטיילת (34 שקפים, אומדן)", url: "https://www.canva.com/d/HoOlKY_nKo8Be5V", date: "2025-05-20" },
    { id: "m4", type: "canva", thumb: "assets/img/th/m4.jpg", title: "מצגת: הטיילת – סופי (40 שקפים)", url: "https://www.canva.com/d/jrQ_bVa-5ac0xHI", date: "2025-07-17" },
    { id: "m5", type: "canva", thumb: "assets/img/th/m5.jpg", title: "פרויקט: טיילת משה דיין, דף אחד", url: "https://www.canva.com/d/n-VTclBOUQ2W0_0", date: "2026-09-01" },
    { id: "m6", type: "canva", thumb: "assets/img/th/m6.jpg", title: "מצגת: הטיילת משה דיין", url: "https://www.canva.com/d/slbf-qzq7mMeP58", date: "2025-06-18" },
    { id: "m7", type: "drive", title: "הצעת מחיר אל-בר, מיצב אמנותי, 212,400 ₪", url: "https://drive.google.com/file/d/1GSRUHLVVYXkpe1ypw8-A638qj8I3RriT/view", date: "2026-12-03" },
    { id: "m8", type: "drive", title: "תיקיית Drive: טיילת משה דיין", url: "https://drive.google.com/drive/folders/1JBs-0Mm1HmGy4t-giIdQgxUZ5ZN8BlqL", date: "2026-12-03" },
    { id: "m9", type: "mail", title: "מייל: הטיילת – תוכנית פרקטית, ותשובת אילן בן-עדי", url: "https://mail.google.com/mail/#all/19534c04cc9e1257", date: "2025-02-23" },
    { id: "m10", type: "mail", title: "מייל: מתקני ציור בטיילת (תמונות וסרטון)", url: "https://mail.google.com/mail/#all/1952ffeeb4694cb1", date: "2025-02-22" },
    { id: "m11", type: "video", title: "סרטון חזון: אם היה אפשר...", url: "assets/video/im-haya-efshar.mp4", date: "2025-02-17" },
    { id: "m12", type: "image", title: "פיילוט עמדת הציור בשטח", url: "assets/img/pilot-painting.jpg", date: "2026-09-01" },
    { id: "m13", type: "image", title: "הדמיית עמדת נגני הרחוב", url: "assets/img/render-musicians.jpg", date: "2026-09-01" },
    { id: "m14", type: "image", title: "מצב קיים: הטיילת מהאוויר", url: "assets/img/existing.jpg", date: "2025-05-20" },
    { id: "m15", type: "image", title: "הכנות: שיפוץ החומה", url: "assets/img/wall-repair.jpg", date: "2025-05-20" },
    { id: "m16", type: "image", title: "אריחי החומה הקיימים", url: "assets/img/tiles.jpg", date: "2025-05-20" },
    { id: "m17", type: "image", title: "אריחי חומה מצוירים", url: "assets/img/tiles-painted.jpg", date: "2025-05-20" },
    { id: "m19", type: "image", title: "הכנות: החומה אחרי שיפוץ", url: "assets/img/wall-repair-2.jpg", date: "2025-05-20" },
    { id: "m20", type: "image", title: "הדמיה: ספסל ומרפסת", url: "assets/img/sim-bench.jpg", date: "2025-05-20" },
    { id: "m21", type: "image", title: "הדמיית מסגרת הקורטן בשקיעה", url: "assets/img/render-frame.jpg", date: "2026-09-01" },
    { id: "m18", type: "image", title: "הדמיה: מרפסת בשקיעה", url: "assets/img/sim-dusk.jpg", date: "2025-05-20" }
  ],

  contacts: [
    { id: "c1", name: "אילן בן-עדי", role: "מקבל ההחלטה במשימה", org: "עיריית אשדוד", email: "ben-adi@ashdod.muni.il", phone: "", note: "ביקש \"קודם השלמת רצף החומה\". התפקיד המדויק לאימות.", k: "assume" },
    { id: "c2", name: "ענת דוד שטיבלמן", role: "אדריכלית העיר, מובילת המשימה", org: "מנהל הנדסה", email: "anatdavids@ashdod.muni.il", phone: "", note: "", k: "fact" },
    { id: "c3", name: "אינג' אילן ברוך", role: "מסגר, ביצוע המתקנים", org: "אל-בר מסגריה (אשדוד) בע\"מ", email: "", phone: "08-8522627, 08-8527365", note: "רח' העמל 15, אזור התעשייה הקלה. פקס 08-8560858.", k: "fact" },
    { id: "c4", name: "החברה העירונית לפיתוח אשדוד", role: "מזמינת העבודה", org: "חברה עירונית", email: "", phone: "", note: "הנמענת של הצעת המחיר 03.12.2026.", k: "fact" },
    { id: "c5", name: "יוסי סבן", role: "שיפוץ החומה", org: "אגף נטיעות ותחזוקה", email: "", phone: "", note: "נכונות לתקן את החומה לפני ההרכבה.", k: "fact" },
    { id: "c6", name: "נעמי", role: "שותפה להפעלה", org: "אומני אשדוד", email: "", phone: "", note: "אילן בן-עדי הציע לקדם איתה את עמדות הציור.", k: "fact" },
    { id: "c7", name: "אריכא", role: "ספק ספסלי בטון", org: "ספק", email: "", phone: "", note: "ספסל בטון מסובב, מק\"ט 1433.", k: "fact" },
    { id: "c8", name: "טופולד", role: "ספק תאורת \"ירח\"", org: "ספק", email: "", phone: "", note: "במצגות מופיע גם בשם \"טופוקר\".", k: "fact" }
  ]
};
