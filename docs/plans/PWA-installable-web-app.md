# The web app is installable (PWA)

- Request (14 Dec 2026): keep the app as a PWA until the Android and iOS apps are published, installable on phones and as close to a native app as possible.
- PR #11. Status: **DONE and live on prod.** Not yet tried on real phones (see the end).

## What was built
- **Manifest, icons and page settings** in `native/pwa/`, copied into the web build by `scripts/site-pages.mjs`, which also fills in the base path. The icons are made from `assets/icon.png` (192 and 512, a maskable 512, and the iPhone icon). The staging build installs as "Fitcheq Staging" so it cannot pass for the real app.
- **The page template**: Expo's `+html.tsx` is ignored for this app (`web.output` is `single`), so the page is a `public/index.html` template, filled in at build time. It adds the manifest link, `viewport-fit=cover`, the iPhone full-screen settings, and no pull-down bounce or tap flash.
- **Service worker** (`pwa/sw.js`): saves only this site's own files, so the app opens offline and starts fast. A page opened online is always fetched fresh; the saved copy is used only if the network fails or takes over 3 seconds. App files (`/_expo`, `/assets`, `/icons`) are cache-first, at most 80 kept. It never touches other sites, so sign-in, gym data and crash reports always go to the network and no personal data is stored. It is registered only in a built app (not `npm run web`).
- **Install card** on the sign-in screen: an Install button where the browser allows it, or the "Share, then Add to Home Screen" hint on an iPhone. It hides once installed or on Not now.

## Checks
- Production build served in headless Chrome: no installability errors, the service worker takes control, the app files are saved, and a deep link renders with the network off. The web smoke test and the test suite pass.
- The first attempt put the base path in links relative to the manifest; a reload on a deep link is answered with the app page from a different folder depth, so the links use the base path.

## Known limits
- iOS can clear a web app's saved data if it is not opened for a few weeks (the person may need to sign in again). Push notifications are not built.
- Open: install on a real Android phone and an iPhone and open once in airplane mode.
