# Ozvy: website concept

A landing page concept for Ozvy, a Czech service that sends a business's former customers an SMS
when it's time to come back (a car service after half a year, a haircut after five weeks).
Everything is in `index.html`: markup, styles, the Oswald mascot as inline SVG, and a small script.
It is not part of the chilldesign.net build (`scripts/build.mjs` only builds `site/`).

Preview: open `ozvy/index.html` in a browser, or `npx serve ozvy` and visit the printed address.

## The idea

**Zákazníci zapomínají. Ozvy ne.** ("Customers forget. Ozvy doesn't.") The page tells one
customer's half year: Petr Dvořák services his Octavia in March, the months pass, and in September
Oswald sends the reminder. The same story runs through the hero, the three steps, the annotated
SMS and the to-do list.

- **Night and day bands.** Dark sections (Dark Gradient 1) show what Ozvy does in the background;
  light sections (Brand White with Light Gradients 1 and 3) show what the owner sees.
- **Echo.** "Ozvy" is close to *ozvěna* (echo). When Oswald sends a message, his own outline
  ripples outwards. It is the only recurring ornament.
- **Oswald's moods follow the story:** watching the SMS go out in the hero, thinking about forgotten customers,
  excited when the SMS goes out, tired at the thought of phone calls and happy once the list is
  done, winking in the footer. He is decorative everywhere except the hero, where clicking him
  sends a ping.

| Section | Anchor | What it shows |
| --- | --- | --- |
| Hero | `#top` | Headline, a time strip from the March visit to the September SMS, Oswald, the SMS |
| Why and how | `#jak` | Why customers don't come back, then three steps |
| Pro koho | `#pro-koho` | Tabs per trade: the year's reminder rhythm and a sample SMS |
| Ukázka SMS | `#ukazka` | The SMS, annotated part by part |
| Výhody | `#vyhody` | A to-do list that checks itself off, four benefits |
| Next step | `#zajem` | "Vy podnikáte. My se ozveme." and the contact button |

## Brand system

Tokens at the top of the `<style>` follow the Brand Guidelines PDF: the primary palette, the
secondary palette (used only inside light gradients and illustration details), the neutral greys
and the gradients, whose stops were sampled from the PDF swatches. Highlights follow the
guideline examples: Cyan on dark, Bolt Blue on light.

**Type.** Headlines and sublines use Agrandir Narrow Bold and Medium; body, buttons and notes use
Inter Medium and Semi Bold. Agrandir is a licensed Pangram Pangram face that is not in this
repository and not on Google Fonts or Adobe Fonts, so the page:

- uses an installed copy of Agrandir Narrow automatically (`local()` in the `@font-face` rules),
- otherwise falls back to Bricolage Grotesque from Google Fonts at 90% width, the closest free
  match to the specimen in the PDF.

To ship the real face, add the licensed `.woff2` files next to `index.html` and add
`url(...)` sources to the two `@font-face` rules. Line breaks will shift slightly; the headlines
use `text-wrap: balance`.

**Logo.** `ozvy` set in the headline face is a placeholder. Swap the two `.wordmark` elements
when the logo exists. Its colours already follow the logo rules: Brand White on dark, Bolt Blue
on light.

## Oswald

Recreated as vector from the mascot sheet (silhouette traced from the sheet, Cyan → Purple rim
light, dark core, glowing eyes). All of it lives in the hidden `<svg><defs>` block at the top of
`<body>`:

- `#os-shape`: the outline. `#os-body`: the shaded body. `#os-face`: eyes for every mood.
- An instance is a `.oswald` element with `data-mood` set to one of `open`, `happy`, `excited`,
  `curious`, `thinking`, `tired` or `wink`. `--lx` and `--ly` set the gaze.
- Moods and blinks are passed as CSS custom properties, because page selectors can't reach
  inside `<use>` clones but custom properties inherit into them.

When final artwork exists, replace `#os-shape`, `#os-body` and the `eyes-*` groups. The rest of
the page only refers to those ids.

## Motion and performance

- One orchestrated moment on load: the months fill in, Oswald pings, and the SMS lands. Every
  other motion answers the visitor (tabs, hover, the menu) or plays once when a section comes
  into view (step 2 and closing pings, the to-do list).
- Oswald floats for about five seconds and blinks up to three times each time he comes into
  view, then rests. No animation runs after the page settles (WCAG 2.2.2).
- Only `transform` and `opacity` animate. Blinks repaint only the small face layer.
- `prefers-reduced-motion` shows every end state at once. Without JavaScript the page is complete:
  the SMS is visible and the first trade is filled in.

## Needs input before launch

- **Contact.** The closing button opens `mailto:ahoj@ozvy.example`, a reserved placeholder
  domain. Replace it with the real address or a sign-up page.
- **Logo and fonts:** see above.
- **SMS details.** The sample messages are illustrative and say so; the businesses and people are
  invented. The sample offers "Odepište STOP" as the opt-out, which assumes replies can be
  received. Reminders like these are likely commercial messages under zákon č. 480/2004 Sb.
  (consent or the existing-customer exception, sender identified, a free opt-out in every
  message), so have the final wording and process checked.
- **Claims.** The page makes no promises about results and contains no testimonials, logos or
  statistics. Add them only from real data.

## Notes on the guidelines PDF

The PDF is adapted from another brand's template, and a few references don't resolve:

- "Lightning Yellow" (highlights), "Pearl White" (gradients) and "Light Grey" (logo on photos)
  are mentioned but not defined. The page uses Cyan and Bolt Blue for highlights, as in the PDF's
  own examples, and Brand White for Pearl White.
- Gray 300 and Gray 400 have the same value (`#4B4F5E`).
- The logo section describes a lightning shape and capital letters from the original template.
