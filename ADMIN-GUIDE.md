# Using your admin

Open **admin.chilldesign.net**. On the left:

- **Design projects**: your portfolio work.
- **Case studies**: long-form project pages.
- **Archive**: experiments and loose work.
- **Categories**, **Subcategories**: the Design filters.
- **Tags**: your own labels (not shown on the site).

Nothing changes on the website until you press **Publish** (bottom right). About a minute
after that, chilldesign.net shows the change.

---

## Add a Design project

1. **Design projects** → **+** (Create).
2. **Title**.
3. Drag your images, GIFs and MP4 videos into **Images, GIFs and videos**. Several files at
   once is fine; drag them into the order you want.
4. **Date**. It sets the "Latest" order, newest first.
5. **Category**, e.g. *Sports*, and optionally **Subcategory**, e.g. *Hockey*. Only Sports'
   subcategories are offered once Sports is chosen.
6. **Tags**: type to pick one, or create a new tag right there.
7. **Description**.
8. **Publish**.

Each image becomes a card in Design. On any image you can switch on:

- **Crisp**: gentler compression, for fine type, logos and sharp edges.
- **Hide from the grid**: shown when the project is opened, but not as its own card.

## Add Archive work

**Archive** → drag images (or MP4s) in → **Publish**. Title and date are optional. Drag
images to reorder. To show a Design project in Archive too, open it → **More** → **Also show in
Archive**.

## Create a case study

A case study opens on its own page on the website, not in the viewer: the cover large at the
top, then the title, chips, intro and facts, then your blocks in exactly the order you arrange
them, and at the end the previous and next case study and a way back to Design.

1. **Case studies** → **+**.
2. Drop the **Cover**, add the **Title**, **Date**, **Category**, **Subcategory** and **Tags**.
   Case studies appear under "Case studies" automatically, and their page shows them as tags,
   e.g. *Case studies · Esports · Counter Strike 2*.
3. **Description** (optional): a short line under the intro.
4. **Case study page** tab: **Intro** (the opening paragraph under the title), **Client**,
   **Role**, **Project type** (e.g. *Season identity*) and **Tools**. Anything left empty is
   simply not shown. Separate tools with commas (*Photoshop, Illustrator, After Effects*): each
   one becomes a tag, like the Tools on the About page. The category tags under the title come
   from **Category** and **Subcategory** by themselves.
5. **Page content** → **+ Add item** → choose a block:
   - **Image**: **Full width** or **Inset** (half the width, centred), optional caption.
   - **Gallery**: images, GIFs and MP4 videos together, in 2 or 3 columns. Drop several files
     at once, in any mix: each lands in the right place by itself, nothing to set. GIFs and
     videos show a moving thumbnail labelled **GIF** or **Video**. To reorder, hover a tile and
     drag it by the handle in its top-right corner. On the site GIFs play exactly as uploaded,
     and videos play silently on a loop while they're on screen. Items in a row share one
     height, so nothing is cropped. 2 columns also suit a before / after. Optional caption.
   - **Animation / GIF**: a GIF or an MP4 loop. Plays silently while it is on screen. Inset or
     full width, optional caption.
   - **Video**: with sound; it starts when the play button is pressed, then has controls.
     Optional cover frame and caption.
   - **Text** (with bold and italic), **Heading**, **Quote** (with who said it), **Divider**.
6. Drag blocks by their handle to reorder: the page follows this order exactly. The ⋯ menu on
   a block duplicates or removes it.
7. **Preview** tab: the real case study page, updating as you type.
8. **Publish**.

Each case study has its own web address to share: *chilldesign.net/#case/* followed by its
**Web address** (in the **More** tab), e.g. *chilldesign.net/#case/gmg-hockey-season-identity*.

## Preview

Every project has a **Preview** tab next to the form. It shows your unpublished changes on the
real site, updating as you type: a Design project in the viewer, a case study on its own page.

## Change, reorder, duplicate, delete

- **Change anything**: open it, edit, **Publish**. To replace an image, drop the new file on
  it.
- **Reorder**: in **Design projects**, drag the handles. The "Latest" order is by date;
  projects with the same date follow this order. Archive items are dragged directly on the
  Archive page.
- **Duplicate**: ⋯ (top right of a project) → **Duplicate**.
- **Hide without deleting**: ⋯ → **Unpublish**. Publish again to bring it back.
- **Delete**: ⋯ → **Delete**. The admin keeps history for a few days, and a nightly backup
  keeps the text and structure beyond that. Prefer **Unpublish** when you might want it back.
- **Undo a change**: the clock icon (top right of a project) shows its history. Pick an
  earlier version → **Restore**.

## Categories and subcategories

- **Categories**: the filter bar. Drag to reorder; the site follows. Each has a **Badge**
  letter, shown on cards and in the filter bar.
- **Subcategories**: the dropdown under a category. Each **Belongs to** one category; drag
  to reorder. You can upload a small SVG **Icon** (the existing ones have built-in icons).
- A category or subcategory with no projects is hidden on the site automatically.

## Tags

Tags are only for you: organising and finding work in the admin.

- **Create**: type a new name in a project's Tags field.
- **Rename**: **Tags** → the tag → edit the name → **Publish**. Every project follows.
- **Merge**: open the tag → ⋯ → **Merge into…** → pick the tag to keep.
- **Delete**: open the tag → ⋯ → **Delete tag** (it's removed from the projects that used it).
- **Find work by tag**: open a tag → **Used in** tab lists every project with it (click to
  open).

## Good to know

- **Upload finished exports** (PNG, JPG, GIF, MP4), not PSD or AI. Your originals are kept
  untouched; the site makes the web sizes itself and never enlarges or crops them.
- **GIFs** are turned into small, smooth video loops automatically when you publish, except
  in a case study **Gallery**, where the GIF itself is shown, untouched.
- **Videos**: MP4 (H.264) exported from Premiere or After Effects works best. Clips straight
  from a phone are fine too: a portrait video (e.g. an Instagram Story) shows as portrait,
  never cropped to landscape. Nothing to set.
- **Sharing chilldesign.net** (X, Discord, iMessage, Facebook, LinkedIn…) shows a large
  preview picture, `site/og-image.png`. The apps keep their own copy of a preview for days.
  After the picture changes: Facebook/Instagram/WhatsApp → Meta's Sharing Debugger
  (developers.facebook.com/tools/debug), **Scrape Again**; LinkedIn → Post Inspector
  (linkedin.com/post-inspector); X and Discord have no refresh button and update within about
  a week. To see the new card at once, share `https://chilldesign.net/?v=2` (any new number).
  iMessage bubbles already sent never change; new messages show the new picture.
- **If a publish can't go live** (e.g. a project without images), the website stays as it
  was and Cloudflare emails you what to fix.
