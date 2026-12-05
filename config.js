// Settings for the family cookbook. Edit this file only; the rest of the app reads from it.
window.COOKBOOK_CONFIG = {
  // The two cooks. "ta" is shown in Tamil script, "en" underneath in English.
  // Optional: add photo: "photos/rj-amma.jpg" (a file next to index.html) so each mom can tap her own face.
  cooks: [
    { id: "rj-amma", ta: "RJ அம்மா", en: "RJ's Amma", colour: "#b5452b" },
    { id: "raj-amma", ta: "Raj அம்மா", en: "Raj's Amma", colour: "#2f6b4f" }
  ],

  appName: "Amma's Kitchen",
  bookTitle: "அம்மாவின் சமையல்",
  bookTitleEn: "Amma's Kitchen",
  bookSubtitle: "Recipes in our mothers' own words and voices",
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
