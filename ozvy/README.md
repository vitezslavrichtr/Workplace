# Ozvy: website concept

A landing page concept for Ozvy, a Czech service that sends a business's former customers an SMS
when it's time to come back (a car service after half a year, a haircut after five weeks).
Everything is in `index.html`: markup, styles, the Oswald mascot as inline SVG, and a small script.
It is not part of the chilldesign.net build (`scripts/build.mjs` only builds `site/`).

Preview: open `ozvy/index.html` in a browser, or `npx serve ozvy` and visit the printed address.

## Tone

Simple, confident, professional and human; not corporate and not overly cute. Only the hero,
the benefits and the closing section use short two-part headlines; the other sections are
described plainly. "Ozvy" takes plural verbs throughout ("Ozvy připomenou", "Ozvy hlídají").

## Sections

| Section | Anchor | What it shows |
| --- | --- | --- |
| Hero | `#top` | "Zákazníci zapomínají. Ozvy ne.", a time strip from the March visit to the September SMS, Oswald, the SMS |
| Jak to funguje | `#jak` | A mock-up of the app's reminder list, then three steps |
| Pro koho | `#pro-koho` | Tabs per trade: the year's reminder rhythm and a sample SMS |
| Ukázka SMS | `#ukazka` | Five parts of a good reminder, next to a sample conversation: the reminder from the business (grey) and the customer's reply (blue), in the style of iMessage. Hovering a part highlights it in the message |
| Výhody | `#vyhody` | A to-do list that checks itself off, three benefits |
| Návratnost | `#navratnost` | A calculator: the visitor's own customers, spend and return rate → estimated revenue |
| Pilot | `#pilot` | Four steps: call, setup, running, evaluation |
| Bezpečnost a data | `#data` | Four principles that follow from GDPR, no technical claims |
| Časté otázky | `#faq` | Six questions |
| Kontakt | `#kontakt` | Contact card with copyable e-mail and phone, and the company details |
| Footer | | Social squares and an updates field, three link columns, the oversized `ozvy` wordmark, copyright and legal links |

The return calculator only multiplies the visitor's inputs (customers × return rate × spend, one
visit per customer). The defaults (300 customers, 2 500 Kč, 10 %) are labelled as an example and
the page states the result is not a promise.

## Brand system

Tokens at the top of the `<style>` follow the Brand Guidelines PDF: the primary palette, the
secondary palette (used only inside light gradients and illustration details), the neutral greys
and the gradients, whose stops were sampled from the PDF swatches. Highlights follow the
guideline examples: Cyan on dark. On the light hero "Ozvy ne." is in Mid Blue, as Bolt's hero
highlight is.

**Backgrounds** follow boltapp.com/pay, measured from a full-page screenshot of it:

- The hero is light (Brand White, `#F8F6FE`; Bolt's is `#F8F7FE`). Behind Oswald sit lavender and
  light-blue planes in the shape of a lightning bolt, with soft edges, as behind the phone on
  Bolt's hero. The nav starts in its light tone over it.
- Every other section is flat Bolt Black (`#020A18`; the screenshot reads `#030919`). There are no
  section gradients, and the light sections ("Jak to funguje", the sample message, the benefits,
  the pilot and the FAQ) became dark. The app mock-up, the to-do list and the contact card stay
  light, as Bolt's product images do on its dark page. The sample conversation uses iMessage's
  dark colours.
- "Návratnost" is the raised band (`#101425`, `--raised`). Its top and bottom edges copy Bolt's:
  a line rising to the right with a lightning notch at the middle, drawn with `clip-path`, in
  units of the viewport width so the angle holds at every size.
- The contact section has Bolt's closing-section shards: a blurred purple-to-blue wedge, a blue
  glow and a sharp purple triangle, top left behind Oswald.

The guideline gradients stay in the tokens. Dark Gradient 2 is still used on the sample-SMS panel
in "Pro koho".

**Type.** Headlines and sublines use Agrandir Narrow Bold and Medium; body, buttons and notes use
Inter Medium and Semi Bold. Agrandir is a licensed Pangram Pangram face that is not in this
repository and not on Google Fonts or Adobe Fonts, so the page:

- uses an installed copy of Agrandir Narrow automatically (`local()` in the `@font-face` rules),
- otherwise falls back to Bricolage Grotesque from Google Fonts at 90% width, the closest free
  match to the specimen in the PDF.

To ship the real face, add the licensed `.woff2` files next to `index.html` and add
`url(...)` sources to the two `@font-face` rules. Line breaks will shift slightly; the headlines
use `text-wrap: balance`.

**Logo.** `ozvy` set in the headline face is a placeholder (nav, footer and the app mock-up).
Its colours already follow the logo rules: Brand White on dark, Bolt Blue on light.

## Oswald

Oswald appears twice: large in the hero, where clicking him sends a ping, and in the contact
section. A small blue silhouette also stands in for a brand symbol before the footer copyright. The product itself is shown through the app mock-up instead.

He is recreated as vector from the mascot sheet (silhouette traced from the sheet, Cyan → Purple
rim light, dark core, glowing eyes). All of it lives in the hidden `<svg><defs>` block at the top
of `<body>`:

- `#os-shape`: the outline. `#os-body`: the shaded body. `#os-face`: eyes for every mood.
- An instance is a `.oswald` element with `data-mood` set to one of `open`, `happy`, `excited`,
  `curious`, `thinking`, `tired` or `wink`. `--lx` and `--ly` set the gaze. The page uses
  `open`, `excited` and `happy`; the other moods are kept for later use.
- Moods and blinks are passed as CSS custom properties, because page selectors can't reach
  inside `<use>` clones but custom properties inherit into them.

When final artwork exists, replace `#os-shape`, `#os-body` and the `eyes-*` groups.

## Footer

A 1:1 copy of the Bolt footer, adapted to Ozvy. boltapp.com refuses automated browsers (Vercel's
security checkpoint), so Bolt's stylesheet wasn't available. The values come from three sources:

- **Screenshots.** The first two screenshots were 2532px-wide windows scaled down to 2000px on
  upload. Chrome's status bubble and the icons Bolt draws at their natural size (the 16×12
  envelope, the 11px arrow) put the scale at 0.79, so every measurement was divided by 0.79. A
  later close-up of the bottom row was at full size and was measured directly.
- **Fonts.** Text was rendered in Inter and matched to the screenshot's glyph widths and stroke
  weight. Headings are Inter 500/20px, links 400/16px with a 30px line, the "Novinky" label
  700/14px, the field 400/14px and the bottom row 500/14px. The badge is Inter 800/10.5px with
  −0.04em tracking: passed through the same 0.79 downscale, it matches Bolt's pill in width,
  height, ink and letter rhythm.
- **Colours.** Colours were sampled from the screenshot. Thin text was corrected for the
  darkening that downscaling causes. Links and the bottom row come out at `#8E92AF`, which was
  read from the full-size close-up. Headings come out at Brand White, the field text and icons
  at `#D3D7ED`, and the divider at `#1D212F`.

Our footer was then rendered at 2532px, scaled the same way and measured with the same script.
Every position checked lands within 1px of Bolt's in the scaled screenshot: columns, headings,
links, field, icons, wordmark, divider and bottom row. As on Bolt, side padding (4.25%), column
starts and the wordmark width (19.55%) follow the window width. Type and vertical spacing are
fixed pixels.

The footer loads Inter 400, 700 and 800 on top of the guideline weights (500 and 600), because
the Bolt footer uses them.

Motion follows the pasted markup. Durations and easing match the rest of this page, not Bolt's
exact values. What the footer contains:

- Top row: two social squares left (LinkedIn, Facebook), "Novinky o Ozvy:" with an e-mail field
  right, as Bolt's "Get updates on Bolt:" row.
- Three link columns starting at 0, 35 and 69% of the width (Ozvy, Spolupráce, Podpora), with a
  "Volná místa" badge in the place of Bolt's "We're hiring" pill. They link only to sections on
  this page, the e-mail and the phone number.
- The temporary `ozvy` wordmark at display size, about a fifth of the screen width, centred. It
  is decorative (`aria-hidden`); swap it for the final logo later.
- A hairline divider and Bolt's bottom row. Left is a small blue mark and "© 2026 Název
  společnosti s.r.o.". Right are the legal links, ending where Bolt's end: Obchodní podmínky,
  Ochrana osobních údajů, Zpracovatelská smlouva, Zásady cookies, and "Nastavení cookies" with a
  toggle icon in the place of Bolt's "Your Privacy Choices". That last one opens the cookie
  settings (below). The mark is a small Oswald
  silhouette standing in for a brand symbol until the final logo exists.
- Motion, as in Bolt's markup: on hover a blue arrow slides in before the link and the label
  moves 16.5px right; a shine (one wide and one narrow streak) sweeps across the badge every
  three seconds, looping as Bolt's pill does. It runs only while the badge is on screen and not at all with
  `prefers-reduced-motion`. Keyboard focus shows the focus ring only.
- Phones, as in Bolt's markup: the social squares move under the wordmark, the columns go
  two-up with Podpora under Ozvy, the field grows to 44px and the wordmark to about 55% of
  the screen width.

## Cookie settings

"Nastavení cookies" in the footer opens Bolt's cookie preferences dialog, measured 1:1 from its
screenshot: 688×600px, the same rows, switches, buttons and colours. Labels are in Czech:
Nezbytné, Analytické, Marketingové, Personalizace; Uložit nastavení, Odmítnout vše, Přijmout vše.

- It is a native `<dialog>`: focus stays inside, Esc, the close button and a click on the
  backdrop close it without saving, and focus returns to the footer button.
- Nezbytné is always on and can't be switched off. The other categories start switched off,
  unlike on Bolt's screenshot, because a pre-ticked box isn't valid consent under GDPR.
- The choice is stored for six months (182 days) in a first-party cookie, `ozvy_consent`, with
  localStorage as a fallback where cookies don't work (a page opened from disk, some previews).
  After six months the dialog shows everything off again.
- Scripts that need consent go into the page as
  `<script type="text/plain" data-consent="analytics">` (or `marketing`, `personalisation`).
  They run only once that category is allowed, on the visit when it is allowed and on later
  visits. Withdrawing a category whose script has already run reloads the page, because a script
  can't be unloaded.
- `window.ozvyConsent.get()` returns the current choice, `window.ozvyConsent.open()` opens the
  dialog, and every saved choice fires an `ozvy:consent` event on `document`.

The page itself sets no cookies apart from `ozvy_consent`, so there is no banner on the first
visit. If analytics or marketing tools are added, a first-visit banner and a description of each
category on the "Zásady cookies" page are needed.

## Motion and performance

- One orchestrated moment on load: the months fill in, Oswald pings, and the SMS lands. Every
  other motion answers the visitor (tabs, sliders, FAQ, hover, the menu) or plays once when a
  section comes into view (the to-do list, the contact ping).
- Oswald floats for about five seconds and blinks up to three times each time he comes into
  view, then rests.
- The one exception is the footer badge's shine, which loops while the badge is on screen, as on
  Bolt. Looping motion with no pause control doesn't meet WCAG 2.2.2 (Pause, Stop, Hide). To
  meet it, let the shine run a few times and stop, or add a way to pause it.
- `prefers-reduced-motion` shows every end state at once. Without JavaScript the page is complete:
  the SMS is visible, the first trade and the calculator defaults are filled in.

## Placeholders to replace

All of these are visible on the page and marked with comments in `index.html`:

- **Contact**: "Jméno Příjmení", "Obchod a piloty", `ahoj@ozvy.example`, `+420 000 000 000`
  (contact card and footer).
- **Company details**: the name in the footer copyright, and "Provozovatel: Název společnosti
  s.r.o., IČO 000 00 000, Ulice 1, 000 00 Město" under the contact card. They moved there
  because Bolt's copyright line carries only the company name. A business website has to show
  the name, IČO and registered address somewhere (§ 435 občanského zákoníku).
- **Legal pages** (Obchodní podmínky, Ochrana osobních údajů, Zpracovatelská smlouva, Zásady
  cookies) don't exist yet. Their footer links have no `href`, so they are inert. Add each URL
  once the page exists.
- **Footer mark**: the small Oswald before the copyright. Replace it with the final symbol.
- **Social profiles**: the LinkedIn and Facebook squares have no `href` yet, so they are inert
  and don't pretend to lead anywhere. Add the profile URLs, or remove a square if the profile
  won't exist.
- **Updates field**: there is no mailing list yet. Without `data-endpoint` on `#updates` the form
  opens a pre-filled e-mail to `ahoj@ozvy.example` and says that sending it completes the
  sign-up. Set `data-endpoint` to the list's sign-up URL (it receives a POST with `email`) to
  sign people up directly.
- **"Volná místa"** badge next to the pilot link: keep it only while pilot places are open.
- **App mock-up** in "Jak to funguje" uses invented data and says so. Swap it for real
  screenshots when the app exists.
- **Logo and fonts**: see above.

## Statements to confirm

The copy describes how the service would work. Check these against the real product and process:

- Customer data is taken over from the business's existing records during the pilot (steps,
  pilot, FAQ).
- Reminder timing is set per service, and texts are prepared together with the business (steps,
  pilot, FAQ).
- The owner sees who was messaged and when, and opt-outs are shown (app mock-up, benefits,
  pilot).
- Pilot: four steps, evaluated together at the end, length and price agreed per business.
- Data: Ozvy acts as processor under a data processing agreement, uses data only for reminders,
  deletes or returns it at the end, writes only to the business's own customers, and every
  message has an opt-out.
- The sample conversation shows the customer replying to the reminder, which assumes replies reach
  the business. The sample reminder itself has no opt-out line, while point 5 next to it, the
  data section and the FAQ say every message has one: add a line (for example "Další
  připomínky nechcete? Odepište STOP.") or adjust those texts.
- Reminders like these are likely commercial messages under zákon č. 480/2004 Sb. (consent or
  the existing-customer exception, sender identified, a free opt-out in every message). Have the
  final wording and process reviewed.

The page makes no promises about results and contains no testimonials, logos or statistics.

## Notes on the guidelines PDF

The PDF is adapted from another brand's template, and a few references don't resolve:

- "Lightning Yellow" (highlights), "Pearl White" (gradients) and "Light Grey" (logo on photos)
  are mentioned but not defined. The page uses Cyan and Bolt Blue for highlights, as in the PDF's
  own examples, and Brand White for Pearl White.
- Gray 300 and Gray 400 have the same value (`#4B4F5E`).
- The logo section describes a lightning shape and capital letters from the original template.
