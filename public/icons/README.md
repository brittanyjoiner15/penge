# PWA icons

The manifest in `vite.config.ts` references three PNGs that are **not yet
committed** (binary assets need real artwork, not placeholders):

- `icon-192.png` — 192×192
- `icon-512.png` — 512×512
- `icon-512-maskable.png` — 512×512, safe-zone padded for `purpose: maskable`

Until these exist, the app still runs and the favicon (`public/favicon.svg`)
works; only the installed-PWA icon will be missing. Drop the three files here
when branding art is ready — no config change needed.
