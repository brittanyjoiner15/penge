# Tech stack (planned)

- **Vite + React + TypeScript** as a PWA (not Next.js) — this app lives
  entirely behind login, so there's no SEO/SSR need. Vite's PWA tooling
  (`vite-plugin-pwa`) is lean and gives an installable, mobile-app-styled
  experience in the browser.
- **Tailwind CSS** for styling.
- **Supabase** — Postgres, Auth, and Realtime. Realtime specifically matters
  for the cheer squad: reactions can show up live without extra
  infrastructure. Matches stated stack preference.
- **PostHog** — product analytics. Called out explicitly in the plan because
  the research found retention (not acquisition) is the real risk for this
  category of app — instrumentation should exist early, not get bolted on
  after launch.
- **Netlify** — hosting/deploy. Matches stated stack preference.

Nothing has been scaffolded yet — this is the intended direction, to be
confirmed again whenever we actually start building.
