# MistakeLab V63.1 — Pastel Glass (Web only)

Complete static web source based on the preceding Grove Motion package. No need to merge patches; copy the entire extracted contents into your existing web repository, preserving its .git directory.

## Six requested changes

1. **New light palette:** #111111, #F7F3EF, #FFE59A, #FFB5C1, #B7E1D1 and #A9D3FF. The old forest-green presentation layer has been replaced. Mint is an occasional accent, not the main canvas. Correct/wrong/selected quiz colors remain distinct.
2. **Cloud controls:** original Guest workspace, Sign in, Sync now, Reload cloud copy, Check sync, My goals and sign-out controls remain bound to the same handlers. They now use pastel frosted pill surfaces and individual icon masks. The live sync status stays a real status element.
3. **Weekly tracker:** separate frosted day capsules inside a focus-panel-inspired surface. Today is yellow with a dark date circle; completed goals are mint. Actual dates and study time are unchanged. Clicking dates still invokes existing date details.
4. **Liquid-glass navigation:** translucent sidebar, toolbar and mobile navigation with soft layered borders and backdrop-filter. The light calendar, panels, forms and existing dashboard pill buttons use the same palette.
5. **Motion:** ambient abstract pastel shapes, existing scroll reveals, glossy highlights and soft shadows, press/hover lift and local ripple feedback. CSS + Web Animations API are used so there is no new framework dependency or build step. Reduced motion and reduced transparency are respected.
6. **Android download:** graphic button and Android icon below workspace account/sync controls, under the landing actions, and under mobile Home quick actions. All instances use the exact supplied GitHub Actions artifact URL, opening in a new tab. This does not modify or rebuild the Android app.

The supplied GitHub Actions artifact may expire and requires GitHub authentication and repo read access. The button links to the requested artifact; it does not claim the APK has been independently verified or uploaded as a public release.

## What is unchanged

All existing application JavaScript other than the newly added presentation script is byte-identical to the Grove Motion source. The previous motion script is retained. The study plan, test library, CSAT/parser code, attempt records, goal management, PYQ Converter and Supabase implementation have not been changed. Dark-theme styling is preserved, apart from the requested additional Android navigation card.

## Validation

- 53 Node test entries passed, including seven new pastel/Android/ripple checks and eight existing motion checks.
- All 49 JavaScript files parse; linked assets and SHA-256 build manifest checks pass.
- CSS delimiter balance and static HTML link/ID checks pass.
- Browser visual layout QA is not completed: the environment has no runnable browser/display. These are automated static and simulated DOM checks, not a live test of signed-in Supabase or a real APK download.

## Preview and deploy

1. Back up your existing workspace, then unzip this package.
2. Copy every extracted file into your existing web repository (do not delete .git).
3. Open the repository in VS Code. Use Live Server, or run `python3 -m http.server 5500` and open http://localhost:5500/.
4. Test light/dark, cloud buttons, day tracker, quiz selection, Android link and mobile layout. The Android link opens GitHub, which may require authentication.
5. From that repository's terminal:

       git status
       git add -A
       git commit -m "Pastel liquid glass web design"
       git push origin main

6. Wait for GitHub Pages to finish deploying. Use a hard refresh. No native app or database update is required.
