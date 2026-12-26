---
name: verify
description: "Use before reporting any change to routerushapp.com as done or pushing it: pages, translations, assets, the Worker."
---

# Verify a website change

1. **Languages.** After an English text change run `python3 tools/build-locales.py`; then `python3 tools/build-locales.py --check` must pass.
2. **Run it.** `python3 -m http.server 8899 --bind 127.0.0.1` in the background. Open `http://localhost:8899/<page>?nomap=1` headless. Without `?nomap=1` each load is a billed map load, so leave it out only when the map itself changed.
3. **Look at it** at 1440x900 and 375x812, in English and in one long language (German). Check the browser console for errors and the changed links and images for 404.
4. **Try to break it.** Pick what fits: fast scroll down and up, reload halfway, reduced motion, no WebGL, a narrow 320 px phone, a missing translation.
5. **After a push to `main`** the site deploys by itself. Wait until the deploy has finished before asking for a new asset address, then open the live page once and check the change is there.
6. **Report** what you ran, the result lines, the captures, and what was not checked (Safari on a real iPhone, for example). Stop the server you started.
