# One-time setup (about 30–45 minutes)

These steps connect your accounts. You only do them once; after that, everything happens in
the admin. Everything here is on free plans, and none of it needs a credit card.

You will end up with:

| Address | What it is |
| --- | --- |
| `chilldesign.net` | your portfolio (static, on Cloudflare's CDN) |
| `admin.chilldesign.net` | your admin, where you add and edit work |
| `media.chilldesign.net` | where your images and videos are served from (cached by Cloudflare) |

Your Sanity project (`orlf0i45`, dataset `production`) is already built into the code, so you
never type the Project ID anywhere. The only value you paste is the **build token**, and only in
one place (step 3.4).

---

## 1. Sanity

Already done: the project `orlf0i45`, the `production` dataset, and the CORS origin
`https://admin.chilldesign.net` with **Allow credentials**.

Still to do:

1. **sanity.io/manage** → chilldesign → **Datasets**: check `production` says **Public**. (Only
   published work becomes readable, which is on your website anyway. Drafts stay private.)
2. **API → Tokens → Add API token**: name `site build`, permissions **Editor** → **Save**.
   Sanity shows the token once. Keep that tab open (or put it in your password manager) until
   step 3.4. Never paste it into chat, email, or any file in the repository.

## 2. Cloudflare account and your domain, 10–20 minutes (plus waiting)

1. Go to **cloudflare.com**, sign up (free).
2. **Add a domain** → `chilldesign.net` → choose the **Free** plan.
3. Cloudflare copies your existing DNS records. **Before continuing, check your email
   records are there**: look for rows of type **MX** (and **TXT** ones mentioning `spf`).
   Compare with your current domain provider's DNS page; they must match, or email to
   contact@chilldesign.net would stop. If unsure, send me a screenshot of both.
4. Cloudflare shows two **nameservers**. At the company where you bought chilldesign.net,
   replace its nameservers with these two. It takes from minutes to a few hours; Cloudflare
   emails you when it's active. You can do steps 3–5 meanwhile; only the custom domains wait
   for it.

## 3. The website (Cloudflare Pages), 10 minutes

1. Cloudflare → **Workers & Pages** → **Create application** → **Pages** → **Connect to Git**.
   Sign in with GitHub, allow access to the **Workplace** repository (**Install & Authorize**),
   select **Workplace** → **Begin setup**.
2. **Set up builds and deployments**:
   - Project name: `chilldesign`
   - Production branch: `main`
   - Framework preset: **None**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: leave empty
3. Open **Environment variables (advanced)** → **Add variable**.
4. **The token goes here, and only here:**
   - Variable name: `SANITY_WRITE_TOKEN`
   - Value: paste the `site build` token from step 1.2
   - Click **Encrypt**, so it's stored as a secret and can't be viewed again.
5. **Save and Deploy**. The first build takes about a minute. Until you publish work in the admin,
   the site shows the current placeholder portfolio.
6. Project → **Custom domains** → **Set up a domain** → `chilldesign.net` → **Continue** →
   **Activate domain**. Repeat for `www.chilldesign.net`.
7. Project → **Settings** → **Builds**:
   - **Deploy hooks** → **Add deploy hook**: name `Publish`, branch `main` → **Save**. Copy the
     URL (**Deploy hook URL**, for step 6). Treat it like a password.
   - **Build watch paths** → Exclude paths: `backup/*` → **Save** (the nightly backup
     shouldn't rebuild the site).
8. Cloudflare → **Notifications** → **Add** → **Pages**, then the deployment-failure alert →
   your email. If a publish ever can't go live, you get an email saying what to fix.

**Forgot the token in 3.4?** Project → **Settings** → **Variables and Secrets** → **Add** →
type **Secret**, name `SANITY_WRITE_TOKEN`, paste the value → **Save**. Then **Deployments** →
the latest one → **Retry deployment**.

## 4. The admin (a second Pages project), 5 minutes

1. **Workers & Pages** → **Create application** → **Pages** → **Connect to Git** → **Workplace**
   → **Begin setup**.
2. **Set up builds and deployments**:
   - Project name: `chilldesign-admin`
   - Production branch: `main`
   - Framework preset: **None**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - **Root directory (advanced)** → Path: `studio`
   - No environment variables. The token is **not** needed here.
3. **Save and Deploy**, then **Custom domains** → **Set up a domain** →
   `admin.chilldesign.net`.

## 5. The image cache (a Cloudflare Worker), 5 minutes

1. **Workers & Pages** → **Create application** → **Workers** → start from **Hello World** →
   name it `media-proxy` → **Deploy**.
2. **Edit code** → replace everything with the contents of `worker/media-proxy.js` from this
   repository → **Deploy**. No variables needed.
3. **Settings** → **Domains & Routes** → **Add** → **Custom domain** → `media.chilldesign.net`
   → **Add domain**.

## 6. Publish = rebuild, 2 minutes

**sanity.io/manage** → chilldesign → **API** → **Webhooks** → **Create webhook**:

- Name: `Publish`
- URL: your **Deploy hook URL** from step 3.7
- Dataset: `production`
- Trigger on: **Create**, **Update**, **Delete** (leave drafts and versions off)
- Filter: `!(_type in ["derivedMedia", "sanity.imageAsset", "sanity.fileAsset"])`
- HTTP method: **POST**
- Leave the rest as it is.

**Save**.

## 7. First login

1. Open **admin.chilldesign.net** and log in with the same account you use on sanity.io.
2. Click **Setup** (top bar) → **Create categories, subcategories and tags**.
3. Add a project and press **Publish**. About a minute later it's on chilldesign.net.

## 8. Nightly backup

Nothing to do. From the first night after the merge, a copy of all your published text and
structure is saved to `backup/content.json` in the repository.

---

### If something doesn't work

- **The site didn't update after Publish.** Cloudflare → the `chilldesign` project →
  **Deployments** shows the latest build. A failed build lists exactly what to fix
  (e.g. "add a cover image"). The previous version stays online meanwhile.
- **GIFs stay GIFs / videos show as 16:9.** The token is missing or wrong: step 3.4, or the
  "Forgot the token" note under step 3.
- **Images don't load.** Check step 5 (the Worker's custom domain).
- **The admin says "CORS" or can't log in.** Check the CORS origin in step 1.
- **The Preview tab is empty.** It needs chilldesign.net to be live (step 3.6).
- **A token was exposed.** sanity.io/manage → **API** → **Tokens** → delete it, create a new one,
  and replace the value in Cloudflare (the "Forgot the token" steps, using **Edit** on the
  existing secret).
