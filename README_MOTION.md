# MistakeLab V63.1 — Grove Motion (Web only)

This is the entire Grove Web release with a new light-mode motion layer inspired by the supplied scrolling design video. Existing layout, palette, pill action buttons, weekly tracker, exam goals, PYQ link, PDF parser, schedule, authentication and sync code are retained.

## Motion
- Scroll-triggered card entrances, with the main hero headline, description and actions arriving in sequence.
- Staggered week date pills and workload calendar cells.
- First-reveal study progress bar motion.
- Short hover, arrow and press interactions for the established light-mode pill controls; hover only on fine-pointer devices.
- Subtle dialog entrance and backdrop transition.
- On Today / Yesterday / Tomorrow actions, animate up to five visible study rows.
- Same dashboard card is not reanimated on ordinary sync redraws.
- Light mode only. Existing dark styles are not modified.
- Respects reduced-motion preferences, cancels motion on theme changes and when the tab is hidden. Unsupported browsers simply display the normal static content. No infinite animations or new dependencies.

## Install
1. Export a backup from the existing website before updating.
2. Unzip this package, copy **all contents** into the existing local web repository (keep its hidden .git directory).
3. Open that repository in VS Code. Preview with Live Server or `python3 -m http.server 5500` and open http://localhost:5500/.
4. In light mode, slowly scroll the Dashboard, expand Revision outlook, select Today/Yesterday/Tomorrow, and hover or press the pill buttons. Check that the motion is brief and all text fits.
5. Switch to dark mode; no new motion should appear. Turn on reduced motion in your operating system and repeat.
6. When satisfied, use `git status`, `git add -A`, `git commit -m "Improve light theme animations"`, `git push origin main` in the existing repository.
7. Wait for GitHub Pages to deploy. Refresh the existing site.

## Verification and limitations
`python3 verify.py` passes; all 46 automated Node test entries pass (see QA_MOTION.log).
Eight added motion tests use a simulated DOM and check animation trigger, stagger, redraw deduplication, motion preference, theme switching, safe route exclusions and visibility. The static asset integrity check also passes. Existing functional JavaScript is identical to the preceding Grove Web package. Only the new motion script, two CSS files, index references, build manifest and motion test/documentation files differ.
Live browser visual and real-device motion testing is still pending because the local browser executable is unavailable. No deployment, authenticated sync, production mutation or Android build has been performed.
