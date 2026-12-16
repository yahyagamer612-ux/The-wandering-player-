export const SERVER_URL = "https://YOUR-SERVER-URL";

export const GRAPHICS_LEVELS = [
  { id: "smooth",    name: "ناعم",          desc: "أجهزة 2GB RAM - فريمات عالية", pixelRatio: 0.75, shadows: false, shadowSize: 512,  fogFar: 170, sunIntensity: 1.2 },
  { id: "good",      name: "جيد",          desc: "هواتف اقتصادية - إضاءة ناعمة",  pixelRatio: 0.9,  shadows: false, shadowSize: 512,  fogFar: 220, sunIntensity: 1.4 },
  { id: "medium",    name: "متوسط",        desc: "أجهزة متوسطة - ظلال خفيفة",     pixelRatio: 1.0,  shadows: true,  shadowSize: 1024, fogFar: 270, sunIntensity: 1.6 },
  { id: "normal",    name: "عادي (حقيقي)", desc: "الشكل العادي الواقعي",          pixelRatio: 1.0,  shadows: true,  shadowSize: 1024, fogFar: 320, sunIntensity: 1.85 },
  { id: "legendary", name: "اسطوري",       desc: "ظلال دقيقة ومدى رؤية بعيد",     pixelRatio: 1.5,  shadows: true,  shadowSize: 2048, fogFar: 400, sunIntensity: 2.1 },
  { id: "ultra",     name: "خارق",         desc: "يفضل فوق 4 غيغا رام",           pixelRatio: 2.0,  shadows: true,  shadowSize: 2048, fogFar: 500, sunIntensity: 2.35 }
];

export const CARS_CATALOG = [
  { id: "sedan",  name: "سيدان أوروبية",  price: 0,   maxSpeed: 42, accel: 28, glbUrl: null, fallbackType: "sedan", color: 0xdc2626 },
  { id: "suv",    name: "دفع رباعي أطلس", price: 180, maxSpeed: 52, accel: 35, glbUrl: null, fallbackType: "suv",   color: 0x2563eb },
  { id: "sport",  name: "سبورت GT كوبيه", price: 420, maxSpeed: 66, accel: 46, glbUrl: null, fallbackType: "sport", color: 0xf59e0b },
  { id: "hyper",  name: "خارقة الصحراء X",price: 850, maxSpeed: 82, accel: 58, glbUrl: null, fallbackType: "hyper", color: 0x10b981 }
];

export const CHARS_CATALOG = [
  { id: "traveler",  name: "رحّالة المغرب", price: 0,   walkSpeed: 9.5,  glbUrl: null, jacket: 0x0284c7, pants: 0x1e293b },
  { id: "courier",   name: "بطل التوصيل",   price: 140, walkSpeed: 11.5, glbUrl: null, jacket: 0xeab308, pants: 0x0f172a },
  { id: "ranger",    name: "حارس المدن",    price: 350, walkSpeed: 14.0, glbUrl: null, jacket: 0x16a34a, pants: 0x1e293b },
  { id: "commander", name: "قائد النخبة",    price: 700, walkSpeed: 16.5, glbUrl: null, jacket: 0x7c3aed, pants: 0x090d16 }
];

export const WEAPONS_CATALOG = [
  { id: "none",   name: "بدون سلاح",  price: 0,   damage: 0,  range: 0,  color: 0x64748b },
  { id: "pistol", name: "مسدس 9mm",   price: 120, damage: 25, range: 38, color: 0x94a3b8 },
  { id: "rifle",  name: "رشاش تكتيكي", price: 320, damage: 45, range: 60, color: 0x334155 },
  { id: "sniper", name: "قناص بعيد",   price: 650, damage: 90, range: 95, color: 0x1e293b }
];

export const MOROCCO_CITIES = [
  { id: "ain_el_aouda", name: "عين عودة",      lat: 33.812, lon: -6.794, wallColor: 0xe7c697, accentColor: 0xb45309 },
  { id: "rabat",        name: "الرباط",         lat: 34.020, lon: -6.841, wallColor: 0xf1f5f9, accentColor: 0x0284c7 },
  { id: "casablanca",   name: "الدار البيضاء", lat: 33.573, lon: -7.589, wallColor: 0xe2e8f0, accentColor: 0x334155 },
  { id: "marrakech",    name: "مراكش",         lat: 31.629, lon: -7.981, wallColor: 0xd97757, accentColor: 0x9a3412 }
];

export const CAR_COLORS = [0xdc2626, 0x2563eb, 0x10b981, 0xf59e0b, 0x9333ea, 0xf8fafc, 0x111827];
