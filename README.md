# COLOR FLOW
A liquid color sorting puzzle: 150 levels, daily puzzle, awards, light and dark themes, offline PWA. No build step.

## Structure
    index.html            screens
    css/style.css         design and animation
    js/logic.js           rules, solver, level generator
    js/app.js             interface, saving, sound, awards
    sw.js                 offline cache
    manifest.webmanifest  install metadata
    icons/                app icons
    tests/test.js         rule and level tests

## Run
    python3 -m http.server 8000
Open http://localhost:8000. Opening index.html directly also plays, but without offline support.
Test with `node tests/test.js`.

## Publish on GitHub Pages
1. Create a public repository, for example `color-flow`.
2. Upload the contents of this folder so `index.html` is at the repository root.
3. Go to Settings, Pages, choose "Deploy from a branch", then `main` and `/ (root)`, and Save.
4. Open https://YOUR-USERNAME.github.io/color-flow/ after the deployment finishes.

## Install
Android and desktop Chrome or Edge: use "Install app" in the browser menu. iPhone and iPad: in Safari, Share, then Add to Home Screen.

## Updating
Raise `VERSION` in `sw.js` with every release, or returning players keep the cached copy.

## Notes
- Levels come from fixed seeds and are solver-checked. Changing the generator changes the levels.
- The daily puzzle follows the device's local date. Progress stays in this browser only.
