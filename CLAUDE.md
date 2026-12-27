# RC customer app: notes for AI agents

The app customers use to order meals ("RC Caterings"). Expo SDK 58, expo-router, Redux Toolkit, TypeScript.

RC is a meal-ordering platform in Sri Lanka, paid cash on delivery. It spans four repos in the RC-Software-Solution org, usually cloned side by side in one `RC/` folder: `Backend`, `Admin`, `Frontend-Customer` and `Frontend-Delivery`.

**Read `../Backend/docs/HANDOVER.md` first** (the `Backend` repo is private). It has the current status, decisions, machine setup and open items for all four repos.

## Rules
- **This repo is public.** Never commit secrets, test logins, client documents or personal details. Those that belong in git go in `Backend`.
- One branch and one PR per piece of work, from `main`. Don't push or merge unless asked: the owner merges.
- Chats and agent memory don't survive a change of laptop or account. Commit plans and prototypes, and record decisions in `Backend/docs/HANDOVER.md`.

## Commands
```bash
npm ci
npx expo start --port 8081     # how the app reaches the Backend: HANDOVER.md, section 3
npx tsc --noEmit && npx jest
npx expo install --check       # CI fails on this whenever Expo publishes a patch; fix with --fix
```

## Design: Heritage (light and dark)
- The direction is in `docs/superpowers/prototypes/DESIGN-heritage.md`; the plan and decisions are in `docs/superpowers/plans/2026-12-26-heritage-redesign.md`. `plugin-prototypes.html` in the same prototypes folder is the visual reference. The other prototypes are rejected or earlier ideas.
- The app has moved past the prototype in three places: the tab bar, the ordering card, and the dish list with its details panel. There, the code is the reference.
- Read colours through `useTheme()` or `makeStyles()` (`theme/ThemeProvider.tsx`), never from `theme/index.ts` directly, or the component won't follow light and dark.
- Inter only, through `AppText`. Touch targets are at least 48 dp. A contrast test covers both modes.
- Show the owner a prototype before building a visible design change.

## Good to know
- Home loads its menu with `services/hooks/useScreenFocusEffect.ts`. The usual focus hook misses the first focus after sign-in.
- Countdown and opening times use the server's clock, not the phone's.
- Dish descriptions: one item per line becomes a list, anything else stays as written. Don't split on commas.
- Never confirm Delete Account while testing: it really deletes the test customer.
- Releases and over-the-air updates: `docs/RELEASE.md`. `OVERVIEW.md` is out of date.
