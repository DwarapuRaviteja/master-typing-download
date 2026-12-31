# MASTER TYPING — Official download portal (v2)

A standalone, premium product landing page and verified Windows download portal for MASTER TYPING v0.9.0. This is a **separate static website**. Your existing typing app, live GitHub Pages site and installer do not need to be rebuilt.

## Included

- Responsive original landing page, real MASTER TYPING logo, local interactive mini typing demo, feature cards, accessible interactive learning tabs, product information, FAQ, and two distribution choices.
- Install for Windows → registration form → real email one-time code → verified private SQL write → automatic GitHub installer download request, with a manual retry link on success.
- View live website → https://dwarapuraviteja.github.io/MASTER-TYPING/
- Creator footer: **Rishi's Creations** → https://dwarapuraviteja.github.io/My_Portfolio/
- Supabase Auth + PostgreSQL integration, owner-only registration table, narrow verified-registration RPC, owner SQL queries and privilege checks.
- No build step, npm dependencies, frontend third-party scripts, or database secrets in public code.

The product and release information is based on the supplied MASTER TYPING v0.9.0 source/readme, limitations document and release screenshot. The preview is an interactive demonstration, not a screenshot of the application. The release is a pre-release; some advanced app features are simplified or still being refined.

## 1 — Preview on your computer

Extract the ZIP. Open the extracted portal folder in VS Code. If Node.js is installed:

```powershell
npm run preview
```

Then open http://localhost:8080/ in your browser. Alternatively, use `python -m http.server 8080` from the portal folder. Do not double-click the HTML for full functionality because modern browsers restrict ES module imports under file://.

The full landing page and interactive preview work locally without backend keys. The registration page intentionally disables code sending until a valid Supabase project URL and publishable key are configured.

## 2 — Create your private SQL database and email verification service

1. Go to https://supabase.com/dashboard and create a dedicated project for this portal. Secure your owner account; do not share account access.
2. In the SQL Editor, open a new query and copy the full contents of **sql/setup.sql**. Run it as the project owner. It creates a private schema `mt_private`, private table `download_registrations`, a verified-identity registration function and an API-facing wrapper. It does not insert any real registration data.
3. Keep `mt_private` out of the Data API Exposed schemas list. Ensure the Data API is enabled for public RPCs. Run `sql/check-privileges.sql` in SQL Editor: anonymous and authenticated visitors must both have false table_read and table_write; only authenticated visitors should have registration_rpc true.
4. Under Authentication, ensure the Email provider is enabled, new email signups are permitted, and **Confirm email** is enabled. Do not disable email confirmation. Use a dedicated project with email authentication only.
5. Under Authentication email templates customize the **Magic Link / OTP** email to send a numeric code instead of a link. Use the template below. For the new-user **Confirm signup** template, use the same code template so first-time email registrations also receive a code.
6. Configure email OTP expiry, length and rate limits in Authentication settings. The UI supports numeric codes of 6–10 digits; six digits is the default. Keep a sensible expiration and rate limit; do not disable the authentication provider protections. Review abuse protections before a public launch.
7. Configure the website URL under Authentication > URL configuration. Suggested URL: https://dwarapuraviteja.github.io/master-typing-download/. This code flow does not require a redirect or callback because the user types the email code into the same page.
8. **For public visitor emails**, configure custom SMTP in the Supabase Auth settings. The built-in SMTP service is restricted to project team email addresses. An SMTP-compatible provider must be configured with the relevant sender verification, account permissions and SMTP credentials. Some services have free quotas, other plans may cost money. SMTP credentials and private email API keys stay only in the provider/Supabase settings — never in GitHub or in config.js.
9. In your Supabase project, open Connect or Project Settings/API Keys. Copy the Project URL and the **publishable** key (starts with sb_publishable_). These are the only values needed in the website source.

### Email template example

Subject: Your MASTER TYPING verification code

```html
<h2>Verify your MASTER TYPING download registration</h2>
<p>Enter this one-time code on the download page:</p>
<p style="font-size:24px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
<p>If you did not request a code, ignore this message.</p>
<p>Rishi's Creations · MASTER TYPING</p>
```

Please use the actual {{ .Token }} placeholder. Do not include {{ .ConfirmationURL }} in these code-only templates.

Official guides:
- https://supabase.com/docs/guides/auth/auth-email-passwordless
- https://supabase.com/docs/guides/auth/auth-email-templates
- https://supabase.com/docs/guides/auth/auth-smtp
- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/guides/database/functions

## 3 — Configure your portal

Open **config.js** and fill these two public values:

```javascript
supabaseUrl: "https://YOUR_PROJECT_REF.supabase.co",
supabasePublishableKey: "sb_publishable_YOUR_KEY",
```

All other URLs are already set to the supplied project details. This implementation expects a modern Supabase publishable key (not a legacy anon JWT). Nothing in the portal requires a service-role key, database password, secret API key, or SMTP password.

The supplied EXE address is:
https://github.com/DwarapuRaviteja/MASTER-TYPING/releases/download/v0.9.0/MASTER-TYPING-Setup-0.9.0-x64.exe

It matches the release name, tag and asset shown in your screenshot. Verify it by copying the download link from GitHub Releases before launch.

## 4 — Publish the public product website

1. Create or use a separate public GitHub repository named `master-typing-download`. Do not overwrite the existing `MASTER-TYPING` app repository.
2. Upload the **contents** of the extracted folder into that repository at the root, including the assets folder and .nojekyll. The SQL files contain setup instructions only, no private information. You can omit docs/tests/scripts/sql from web deployment if desired; keep them in your source repository or a local copy.
3. If you previously published the first Firebase portal at this repository, replace its contents with the v2 files and remove obsolete Firebase-specific files (backend.js, download.js, download.html, firestore.rules). Keep any unrelated repo files only when needed.
4. GitHub repository → Settings → Pages → Build and deployment → Deploy from a branch → main → /(root) → Save.
5. Wait until the Pages deployment succeeds. Your suggested live product website will be https://dwarapuraviteja.github.io/master-typing-download/.
6. On your portfolio, link the MASTER TYPING project to the new portal. The portal has a separate View live website button linking to the existing typing application. The existing GitHub release still hosts the real installer.

GitHub's official guide:
https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

### Command line alternative (new empty repository)

Use the extracted portal folder, not the root of a Windows drive.

```powershell
git init
git add .
git commit -m "MASTER TYPING official download portal v2"
git branch -M main
git remote add origin https://github.com/DwarapuRaviteja/master-typing-download.git
git push -u origin main
```

If the repository already exists with commits, clone it first and copy the new files into that clone. Do not force-push.

## 5 — View and manage your private visitor records

Supabase Dashboard → project → SQL Editor. Run the supplied **sql/owner-queries.sql** SELECT statements, or choose the mt_private schema in Table Editor if your project supports it.

Use the SQL Editor results to inspect/filter registrations, export CSV, or run queries for statistics. Only your project owner and specifically authorized project administrators have database administrative access. You can search records by email or name and honor verified deletion requests. The SQL table includes the user ID, full name, gender, verified email, email_verified flag, consent version, and server-generated first/last registration timestamps. Repeated verified registration of the same account updates the same record. If you delete the Auth account, its registration row is automatically removed by the foreign key. There is no public admin dashboard or browser-based database query credential.

## 6 — Acceptance checklist before sharing with the public

- Open the deployed landing page on desktop and mobile; confirm the home demo, tabs, links and FAQ work.
- Visit the Windows registration form. Test with a real email address you control and another address outside your project team once SMTP is configured.
- Confirm that no registration row exists merely after sending the email. Wrong or expired codes must not reveal the installer.
- Enter a valid code. Confirm a SQL registration record appears before the installer request. Browser download settings may present a prompt, so the success view provides a manual download link too.
- Confirm the GitHub installer link downloads the expected Windows EXE. Run it only after verifying its source; the current installer release is unsigned.
- Repeat the same verified email. Confirm only one registration row for the same user ID is updated.
- Run the privilege check SQL and independently test that an anonymous and a regular authenticated visitor cannot read, list or modify the private table via the Data API.
- Before launch, finalize your retention policy and privacy contact, provider quota and abuse protections.

## Security and scope

The portal is static and uses Supabase's hosted authentication and Data API rather than a separate hosted application server. Verified registration is enforced by the database: the private function looks up the authenticated user's confirmed email in auth.users, checks the matching identity, validates consent and fields, and upserts only that user's own record. The browser cannot provide the persisted email, user ID or timestamps. A visitor has no direct table access. The access token and form values are kept in browser memory only and cleared on successful registration. The client requests local logout after success.

The GitHub EXE asset resides in a public repository. The verification workflow gates the portal's download button but **cannot prevent someone discovering or sharing the actual public asset URL**. To make downloads genuinely private you would need private artifact storage and a trusted backend issuing time-limited access URLs. This is a registration gate, not a secret download mechanism.

The automatic request never runs the installer; the user must approve/open the file. Registration is not proof that a user completed the installer download. The portal does not track the user's typing activity, and the offline typing app is unchanged. Email verification, database integration, real email delivery, SQL privileges and browser download behavior still require live acceptance testing after configuration. The portal itself requires internet for registration.

## Source tree

- index.html — product landing page; register.html — registration and verification; privacy.html — privacy notice.
- styles.css — responsive visual design; home.js — demo and navigation.
- config.js — public project configuration and links.
- api.js — real Supabase REST OTP + registration API client.
- register.js — form, state transitions and automatic download request.
- sql/ — schema, security functions, owner queries, privilege checks.
- tests/ — mocked API and controller verification.
- scripts/serve.mjs — local preview.
- docs/VALIDATION.md — validation and remaining limitations.

Run `npm test` with Node.js 20+ (no npm install required).
