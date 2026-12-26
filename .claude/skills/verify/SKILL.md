---
name: verify
description: "Use before reporting any change to routerushapp.com as done or pushing it: pages, translations, assets, the Worker."
---

# Verify a website change

1. **Languages.** After an English text change rebuild the other languages and run `--check` (README, "Languages").
2. **Run it.** Serve it in the background (README, "Running locally") and open `<page>?nomap=1` headless. Without `?nomap=1` each load is a billed map load, so leave it out only when the map itself changed.
3. **Look at it** at 1440x900 and 375x812, in English and in one long language (German). Check the browser console for errors and the changed links and images for 404.
4. **Try to break it.** Pick what fits: fast scroll down and up, reload halfway, reduced motion, no WebGL, a narrow 320 px phone, a missing translation.
5. **After a push to `main`** wait for the deploy (CLAUDE.md says how to tell), then open the live page once and check the change is there.
6. **Report** what you ran, the result lines, the captures, and what was not checked (Safari on a real iPhone, for example). Stop the server you started.
