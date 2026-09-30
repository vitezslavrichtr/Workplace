# One-time setup (about 30–45 minutes)

These steps connect your accounts. You only do them once; after that, everything happens in
the admin. Everything here is on free plans, and none of it needs a credit card.

You will end up with:

| Address | What it is |
| --- | --- |
| `chilldesign.net` | your portfolio (static, on Cloudflare's CDN) |
| `admin.chilldesign.net` | your admin, where you add and edit work |
| `media.chilldesign.net` | where your images and videos are served from (cached by Cloudflare) |

Write down these values as you go; you'll paste them in later steps:
**Project ID**, **Build token**, **Deploy hook URL**.

---

## 1. Sanity (your admin's storage), 5 minutes

1. Go to **sanity.io**, click **Get started**, sign up with Google or email.
2. Create a new project called **chilldesign**. If asked for a dataset, choose
   **production** with **Public** visibility. Skip any "starter template" offers.
3. Open **sanity.io/manage** → your project. Copy the **Project ID** (8 letters/numbers).
4. **API → CORS origins → Add CORS origin**:
   - `https://admin.chilldesign.net`, tick **Allow credentials**, then Save.
5. **API → Tokens → Add API token**: name it `site build`, permission **Editor**, then Save.
   Copy the token (**Build token**). It lets publishing turn GIFs into videos.

## 2. Cloudflare account and your domain, 10–20 minutes (plus waiting)

1. Go to **cloudflare.com**, sign up (free).
2. **Add a domain** → `chilldesign.net` → choose the **Free** plan.
3. Cloudflare copies your existing DNS records. **Before continuing, check your email
   records are there**: look for rows of type **MX** (and **TXT** ones mentioning `spf`).
   Compare with your current domain provider's DNS page; they must match, or email to
   contact@chilldesign.net would stop. If unsure, send me a screenshot of both.
4. Cloudflare shows two **nameservers**. At the company where you bought chilldesign.net,
   replace its nameservers with these two. It takes from minutes to a few hours; Cloudflare
   emails you when it's active.

## 3. The website (Cloudflare Pages), 10 minutes

1. Cloudflare → **Workers & Pages → Create → Pages → Connect to Git**, allow access to
   GitHub, pick the repository **Workplace**, production branch **main**.
2. Build settings:
   - Build command: `npm run build`
   - Build output directory: `dist`
3. **Environment variables** (Production):
   - `SANITY_PROJECT_ID` = your Project ID
   - `SANITY_WRITE_TOKEN` = your Build token (click **Encrypt**)
   - `NODE_VERSION` = `22`
4. **Save and Deploy**. (Until content exists it shows the current placeholder portfolio.)
5. Project → **Custom domains → Set up a custom domain** → `chilldesign.net`, then again
   for `www.chilldesign.net`.
6. Project → **Settings → Builds & deployments**:
   - **Deploy hooks → Add**: name `Publish`, branch `main`. Copy the URL (**Deploy hook URL**).
   - **Build watch paths → Exclude**: `backup/*` (the nightly backup shouldn't rebuild the site).
7. Cloudflare → **Notifications → Add** → **Pages** → *Deployment failed* → your email. Then if a
   publish ever can't go live, you get an email saying what to fix.

## 4. The admin (a second Pages project), 5 minutes

1. **Workers & Pages → Create → Pages → Connect to Git** → the same **Workplace** repository.
2. Build settings:
   - Root directory: `studio`
   - Build command: `npm run build`
   - Build output directory: `dist`
3. Environment variables:
   - `SANITY_STUDIO_PROJECT_ID` = your Project ID
   - `NODE_VERSION` = `22`
4. Deploy, then **Custom domains** → `admin.chilldesign.net`.

## 5. The image cache (a Cloudflare Worker), 5 minutes

1. **Workers & Pages → Create → Worker**, name it `media-proxy`, click **Deploy**, then **Edit code**.
2. Replace the code with the contents of `worker/media-proxy.js` from this repository, then **Deploy**.
3. **Settings → Variables and Secrets → Add**: `SANITY_PROJECT_ID` = your Project ID.
4. **Settings → Domains & Routes → Add → Custom domain** → `media.chilldesign.net`.

## 6. Publish = rebuild, 2 minutes

**sanity.io/manage** → project → **API → Webhooks → Create webhook**:

- Name: `Publish`
- URL: your **Deploy hook URL**
- Dataset: `production`
- Trigger on: **Create, Update, Delete** (leave "drafts" off)
- Filter: `!(_type in ["derivedMedia", "sanity.imageAsset", "sanity.fileAsset"])`
- HTTP method: **POST**

Save.

## 7. First login

1. Open **admin.chilldesign.net** and log in with the same Sanity account.
2. Click **Setup** (top bar) → **Create categories, subcategories and tags**.
3. Add a project and press **Publish**. About a minute later it's on chilldesign.net.

## 8. Nightly backup (optional, 1 minute)

GitHub → the **Workplace** repository → **Settings → Secrets and variables → Actions →
Variables → New repository variable**: `SANITY_PROJECT_ID` = your Project ID. From then on, a
copy of all your text and structure is saved to `backup/content.json` every night.

---

### If something doesn't work

- **The site didn't update after Publish.** Cloudflare → the website project →
  **Deployments** shows the latest build. A failed build lists exactly what to fix
  (e.g. "add a cover image"). The previous version stays online meanwhile.
- **Images don't load.** Check step 5 (the Worker's domain and its `SANITY_PROJECT_ID`).
- **The admin says "CORS" or can't log in.** Check step 1.4.
- **The Preview tab is empty.** It needs chilldesign.net to be live (step 3.5).
