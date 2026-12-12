# Simple Fitness Tracker

A fitness tracker you fill in by hand. No wearables and no build step.

- Profile with age and BMI classification at the top
- Workout log, daily check-in (steps, water, sleep, weight), 7-day chart and streak
- Suggested workout based on your recent activity
- Daily calorie and nutrient targets, plus a 7-day meal plan (Filipino or international)
- Works with no account: data is saved in the browser, with copy and restore backup
- Optional accounts and cloud sync, so data follows you across devices

## Files

```
index.html           page markup
css/style.css        styles
js/app.js            app logic, meal data and sync client
favicon.svg          icon
vercel.json          security headers and clean URLs
api/_lib.js          shared server helpers (not a route)
api/signup.js        POST  create account
api/login.js         POST  log in
api/logout.js        POST  log out
api/me.js            GET   who am I (also tells the page whether sync is set up)
api/data.js          GET / PUT  load and save the user's data
api/delete-account.js POST delete account and cloud data
```

## Deploy on Vercel

1. Push this folder to a Git repo, then in Vercel choose Add New, Project and import it.
   Framework Preset: Other. Leave Build Command and Output Directory empty. Deploy.
   The tracker now works in local-only mode.
2. To turn on accounts and sync, add a database:
   Project, Storage tab, then add **Upstash Redis** from the Marketplace and connect it to this project.
   Vercel adds the environment variables for you (`KV_REST_API_URL` and `KV_REST_API_TOKEN`,
   or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`; either pair works).
3. Redeploy. The "Account & sync" card appears on the page.

Until the database is connected, the account card stays hidden and nothing breaks.

CLI alternative: `npm i -g vercel`, then `vercel` (preview) or `vercel --prod`.

### Run locally with sync

```
vercel link
vercel env pull .env.local
vercel dev
```

Without Vercel, `npx serve .` serves the page in local-only mode (no `/api`).

## How sync works

- Local first: the page always saves to the browser, then pushes to the server a moment later.
- One JSON document per user. The newest save wins, so editing on two devices at the same time
  can overwrite the older change. On first login the local and cloud data are merged.
- Passwords are hashed with scrypt. Sessions are random tokens in an HttpOnly, SameSite cookie
  (30 days); only a hash of the token is stored.
- Login attempts are rate limited. State-changing requests must be same-origin JSON.
- The server checks the shape of saved data and drops anything unexpected.

## Things to know before sharing it publicly

- There is no email verification and no password reset. A forgotten password means a new account.
  Add an email service (for example Resend) if you need those.
- This stores health-related details (weight, height, birthday, workouts) tied to an email address.
  Publish a short privacy notice, and check the rules that apply where your users live.
- Calorie and meal figures are estimates, not medical advice.
- Files are not cache-busted. After an update, a hard refresh may be needed.
