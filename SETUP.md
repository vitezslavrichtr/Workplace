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

## 3. The website, 10 minutes

All three parts (website, admin, image cache) are Cloudflare **Workers** connected to your GitHub
repository. Don't use "Continue to Pages" (the legacy workflow).

1. Cloudflare → **Workers & Pages** → **Create application** → **Continue with GitHub**. Sign in
   as **vitezslavrichtr**; when GitHub asks where to install Cloudflare's app, pick
   **vitezslavrichtr** → **Only select repositories** → **Workplace** → **Install & Authorize**.
2. Select **vitezslavrichtr/Workplace**.
3. **Set up your application**:
   - Project name: `chilldesign` (exactly this)
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy` (already filled in)
   - Preview command: leave as it is
   - **Deploy**. The first build takes about a minute. Until you publish work in the admin, the
     site shows the current placeholder portfolio.
4. **The token goes here, and only here:** open the `chilldesign` Worker → **Settings** →
   **Build** → **Variables and secrets** → **Add**:
   - Type: **Secret** (if there's an **Encrypt** button instead, click it)
   - Variable name: `SANITY_WRITE_TOKEN`
   - Value: paste the `site build` token from step 1.2
   - **Save**. It's stored encrypted, used only while building, never by the live site.
5. Still in **Settings** → **Build**: open the build history (or **Deployments**) → the latest
   build → **Retry build**, so the next build uses the token.
6. Still in the `chilldesign` Worker → **Settings**:
   - **Domains & Routes** → **Add** → **Custom domain** → `chilldesign.net` → **Add domain**.
     Repeat for `www.chilldesign.net`. (This needs step 2 to be active. If Cloudflare says a DNS
     record already exists for that name, delete only that **A**/**AAAA**/**CNAME** record in
     **DNS** → **Records**, never the **MX** or **TXT** ones, then try again.)
   - **Build** → **Deploy Hooks**: name `Publish`, branch `main` → **Create**. Copy the URL
     (**Deploy hook URL**, for step 6). Treat it like a password.
   - **Build** → **Build watch paths** → Exclude paths: `backup/*` → **Save** (the nightly backup
     shouldn't rebuild the site).
7. Cloudflare → **Notifications** → **Add** → the Workers Builds failure alert → your email. If a
   publish ever can't go live, you get an email saying what to fix.
8. **One address: `https://chilldesign.net`.** The site answers on `www.chilldesign.net` and on
   plain `http://` too (step 6); this rule sends all of those to the one canonical address, keeping
   the rest of the link (`/page?x=1`). It's a Cloudflare setting, not part of the repository, so
   it is set here once. Cloudflare → the **chilldesign.net** domain → **Rules** → **Overview** →
   **Create rule** → **Redirect Rule**:
   - Rule name: `One address: https://chilldesign.net`
   - **If incoming requests match…** → **Custom filter expression** → **Edit expression**, paste:
     ```
     (http.host eq "www.chilldesign.net") or (http.host eq "chilldesign.net" and not ssl)
     ```
   - **Then…** → Type: **Dynamic** → Expression, paste:
     ```
     concat("https://chilldesign.net", http.request.uri.path)
     ```
     Status code: **301** → tick **Preserve query string** → **Deploy**.

   It only matches those two hostnames, so `admin.` and `media.chilldesign.net` and email are
   untouched, and it changes no DNS records (keep the `www` custom domain from step 6: the rule
   answers before the Worker does). It can't loop: its target, `https://chilldesign.net`, doesn't
   match it. To check it, run `npm run check:domains` (all four variants, paths, query strings,
   one hop each, the link preview tags, and that admin and media aren't redirected).

## 4. The admin, 5 minutes

1. **Workers & Pages** → **Create application** → **Continue with GitHub** →
   **vitezslavrichtr/Workplace**.
2. **Set up your application**:
   - Project name: `chilldesign-admin` (exactly this)
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - If the form has **Advanced settings** → **Path** (root directory), enter `studio`.
   - No variables. The token is **not** needed here.
3. **Deploy**. If you couldn't enter the path in step 2: **Settings** → **Build** → **Build
   configuration** → edit → **Root directory**: `studio` → **Save**, then retry the latest
   build (the first build deployed the wrong folder; the retry replaces it).
4. **Settings** → **Domains & Routes** → **Add** → **Custom domain** → `admin.chilldesign.net`.

## 5. The image cache, 5 minutes

1. **Workers & Pages** → **Create application** → **Continue with GitHub** →
   **vitezslavrichtr/Workplace**.
2. **Set up your application**:
   - Project name: `media-proxy` (exactly this)
   - Build command: leave empty
   - Deploy command: `npx wrangler deploy`
   - If the form has **Advanced settings** → **Path** (root directory), enter `worker`.
   - No variables.
3. **Deploy**. If you couldn't enter the path in step 2: **Settings** → **Build** → **Build
   configuration** → edit → **Root directory**: `worker` → **Save**, then retry the latest
   build.
4. **Settings** → **Domains & Routes** → **Add** → **Custom domain** → `media.chilldesign.net`.

## 6. Publish = rebuild, 2 minutes

**sanity.io/manage** → chilldesign → **API** → **Webhooks** → **Create webhook**:

- Name: `Publish`
- URL: your **Deploy hook URL** from step 3.6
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

- **The site didn't update after Publish.** Cloudflare → the `chilldesign` Worker → its
  builds list shows the latest build. A failed build lists exactly what to fix
  (e.g. "add a cover image"). The previous version stays online meanwhile.
- **GIFs stay GIFs / videos show as 16:9.** The token is missing or wrong: step 3.4.
- **Images don't load.** Check step 5 (the `media-proxy` Worker's custom domain).
- **The admin says "CORS" or can't log in.** Check the CORS origin in step 1.
- **The Preview tab is empty.** It needs chilldesign.net to be live (step 3.6).
- **`www.` or `http://` doesn't go to https://chilldesign.net.** The Redirect Rule from step 3.8
  is missing or edited; `npm run check:domains` shows which address does what.
- **A token was exposed.** sanity.io/manage → **API** → **Tokens** → delete it, create a new one,
  and replace the value in Cloudflare (step 3.4, using **Edit** on the existing secret).
