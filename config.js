// Settings for the family cookbook. Edit this file only; the rest of the app reads from it.
window.COOKBOOK_CONFIG = {
  // Everyone who records. Ids stay fixed once recipes exist (rani and chitra keep their old ids).
  // "en" is shown in the app; "ta" is used in the printed book.
  // template: the look of their pages in the book: silk (Kanchipuram silk), checks (paalum pazhamum), kandangi (plum silk with gold zari), lotus (indigo silk) or kolam.
  // Optional: add photo: "photos/rj-amma.jpg" (a file next to index.html) so each mom can tap her own face.
  cooks: [
    { id: "rj-amma", ta: "ராணி", en: "Rani", colour: "#b5452b", template: "silk" },
    { id: "raj-amma", ta: "சித்ரா", en: "Chitra", colour: "#2f6b4f", template: "checks" },
    { id: "rj", ta: "RJ", en: "RJ", colour: "#7a2e5c", template: "kandangi" },
    { id: "raj", ta: "Raj", en: "Raj", colour: "#2d5b8a", template: "lotus" },
    { id: "guest", ta: "விருந்தினர்", en: "Guest", colour: "#8a6a2d", guest: true, template: "kolam" }
  ],

  appName: "Kitchen Stories",
  // true = the on-screen book shows two-page spreads with a page-turn (print is unaffected)
  flipBook: false,
  bookTitle: "சமையல் கதைகள்",
  bookTitleEn: "Kitchen Stories",
  bookSubtitle: "Recipes from our family, in our own words and voices",
  // Printed on its own page after the title page. Change it to your own words.
  bookDedication: "For our children, and theirs, so the taste of home never gets lost.",

  // The web address where this app is hosted, ending in "/". QR codes in the book point here.
  // Leave empty while trying it out: QR codes then use the address the page was opened from.
  publicUrl: "https://rjsankar.github.io/moms-cookbook/",

  // Online storage, so recordings from the moms' phones reach the book. Leave empty to keep
  // everything on this one device (fine for trying it out). See README.md, "Going online".
  supabaseUrl: "https://omlmhsqgxmmpswcssnnv.supabase.co",
  supabaseAnonKey: "sb_publishable_cQTs9YI-9wt3r0vjQ0dqqw_eQh3Q-sR",

  // Language for the phone's built-in speech-to-text. ta-IN = Tamil (India).
  speechLang: "ta-IN"
};
