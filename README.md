# நம்ம வீட்டு சமையல் · Our Family Kitchen

A phone web page where the family (Rani, Chitra, RJ, Raj and guests) record recipes by voice, and RJ turns them
into a printed A5 book with a QR code on every recipe that plays the original recording.

## Screens
- **Record** (opens by default): tap your name, tap the big red button, speak, tap Done. Saved. That's all the moms see.
- **For RJ** (small link at the bottom, or `#recipes`): list of recordings. Open one to listen, read what the
  phone heard, fill in dish name, ingredients and steps, add a photo, tick "ready for the book".
- **Book** (`#book`): cover plus one A5 page per ready recipe with its QR code. "Print or save as PDF".
- **QR page** (`#play-<id>`): what a QR scan opens. Big play button.

## Try it on a computer now
Download the folder and open `index.html` in Chrome. Recordings stay in that browser only.

## Choices made (guesses, easy to change)
- **Speech to text:** the phone's own built-in recognition (Chrome on Android, Tamil `ta-IN`). Free, no keys, runs while
  she speaks. Quality with mixed Tamil/English and older voices is unknown; the audio is always kept, so a bad
  transcript just means more typing for RJ. iPhone Safari support is patchy.
- **Turning the transcript into title/ingredients/steps:** done by RJ on the review screen (with a "copy into steps"
  helper). An automatic AI pass would need a paid API key.
- **Storage:** on the device by default. Online storage (below) is needed for recordings from the moms' phones to
  reach RJ, and for the QR codes to work for other people.
- **Book:** A5, Noto Serif Tamil. Print through Chrome's "Save as PDF".

## Going online (needed before the moms use it alone)
1. Create a free Supabase project. Run `supabase-setup.sql` in its SQL editor.
2. Put the project URL and the "anon public" key into `config.js`.
3. Host this folder on any static HTTPS host (GitHub Pages, Netlify or Cloudflare Pages, all free) and put that
   address in `config.js` as `publicUrl`.
4. Open the address on each mom's phone and "Add to Home screen".

Note: the address and key let anyone who has them add recordings. Keep the link within the family.
