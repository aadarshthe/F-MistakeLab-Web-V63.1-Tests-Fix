# MistakeLab V63.1 — populated Tests screen hotfix

## Bug
Error shown by the Android Tests route: `TypeError: Cannot read properties of undefined (reading 'attempts')`.

**Confirmed and reproduced:** the Android performance-optimized `ml30Card(t, index)` in `js/03-exam-and-reports.js` expects a per-render attempts index. The decorator in `js/18-strategy-lab.js` accepted only the test and called `oldCard(t)`, dropping the index that the library grouping code supplied. This fails as soon as a populated library tries to render a card, while an empty library does not exercise the buggy path. It is a UI rendering crash, not evidence of missing cloud records.

## Fix
- The strategy decorator forwards all renderer arguments in both builds.
- Android retains its efficient per-render index and safely falls back to the existing attempts array when a legacy direct card call has no index.
- No tests, attempts, files, goal workspaces, accounts, schema, marking schemes or appearance settings are reset or migrated.
- Changes to V63.0 sync logic: none.

## Evidence
- Before patch: four of five new targeted regression tests failed, reproducing the exact screenshot error and the two-file stack.
- After patch: eight Android and six web targeted checks pass, including the actual Strategy Lab wrapper, populated/empty library, filtered library, changed workspace and new attempts, large 500-test library (50,000 synthetic question entries), direct legacy call and native Tests route dispatch.
- Full web JS suite: 34/34.
- Full Android bundled JS suite: 45/45.
- Mocked sync stress suite: 11/11.
- Total: 90/90 automated JS checks, including the new tests; no physical phone or real authenticated account was available. Live Supabase sync still needs device verification.

## Update
1. Back up existing data. Do not uninstall or clear storage.
2. Install the provided compatible V63.1 APK over the provided V63 APK; for a GitHub-built APK, signing compatibility is not guaranteed. If install is rejected, stop and preserve the old app.
3. For the web update, replace the source in the existing GitHub V63 website repository; commit, push and let Pages redeploy. For GitHub Android builds, replace the existing Android source at repository root and run the bundled Actions workflow.
4. Sign in with the same account, select UPSC, open Tests. Existing tests should render with all prior controls and counts. Run Check sync after opening. If any distinct error remains, send the full new message.
5. No new repository or Supabase SQL setup required. The hotfix does not prove two-way live sync by itself.

## Changed files
Web and Android: `js/18-strategy-lab.js`, versioned index, manifests, verification and new regression suite.
Android only: `js/03-exam-and-reports.js`, Gradle version and workflow artifact label.

Android build: :app:testDebugUnitTest, :app:lintDebug and :app:assembleDebug completed successfully. APK signature verified and certificate matched the provided V63 APK.
