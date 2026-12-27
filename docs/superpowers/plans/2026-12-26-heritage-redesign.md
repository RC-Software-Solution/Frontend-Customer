# RC Customer · Heritage redesign (light + dark) — Implementation Plan

> For the executing session: work phase by phase, one commit per task, run `npx tsc --noEmit` and `npx jest` after every task. Check boxes as you go.

**Goal:** Apply the approved Heritage look to the customer app: cream/forest-green, Inter only, consistent corners, light and dark modes, less text. Same screens, wording and flow.

**Visual reference (source of truth):** `docs/superpowers/prototypes/plugin-prototypes.html` (Light/Dark switch; style panel at the bottom) and `docs/superpowers/prototypes/DESIGN-heritage.md`. Open the HTML next to the simulator while working.

**Scope:** Home, Menu list, Cart, Orders (`orderStatus`), Payments, Notifications, Profile, Sign In, plus the shared tab bar. Other screens (order history, welcome, onboarding, sign-up, verify, password reset) only inherit the new tokens and primitives; restyle them afterwards in a separate pass.

**Spec constraints that still apply** (`specs/2026-10-26-mobile-ui-modernization-design.md` §3): no blur; at most one gradient, never behind scrolling content (Heritage uses none); Reanimated only for animation; `FlatList` with `keyExtractor`; shadows on repeated rows `elevation ≤ 2`; bundled raster assets ≤ 1.5 MB; every state designed.

## Decisions (confirmed by the product owner, 2026-12-26)

1. **Font: Inter.** Add `@expo-google-fonts/inter` (the one allowed new dependency; the old "no new dependencies" rule is waived for it) and remove Nunito. Inter is the free stand-in for Uber Move, which is proprietary.
2. **Dark mode: an in-app setting.** The user picks Light, Dark or System (default System). The choice is saved on the phone. The old "light only" lock is dropped.
3. **Touch targets: 48 dp minimum** (old spec). The prototype was drawn at 44, so build every control 4 px taller; same look.
4. **Tab bar: keep `TAB_BAR_HEIGHT` = 76.** No screen padding changes.

## Phase 1 — Foundation (tokens, theme switching, font)

- [x] **1.1 Tokens.** In `theme/index.ts`:
  - Add light and dark colour sets. Light: bg `#FBF7EE`, surface `#FFFFFF`, ink `#0A0A0F`, muted `#6B614F`, line `#E4DAC6`, field border `#8A7F69`, brandStrong `#2E7D32`, danger `#B3321F`. Dark: bg `#0E1710`, surface `#17231A`, ink `#EDEBE3`, muted `#9DB1A1`, line `#243428`, field border `#5D7563`, link/brandStrong `#69BF70`, danger `#FF9B8F`. Brand fill `#69BF70` with `onBrand #0A0A0F` in both. Keep the existing key names so call sites don't change; add `unreadBg` (`#F3F9EE` / `#1D2D20`), `totalCard` colours (light: `#17391B` fill, white text `#C4E6C8` sub; dark: `#69BF70` fill, `#0A0A0F` text), `noteBg/noteFg` (light `#FDE8E7/#A12622`, dark `#4A1816/#FF9C96`).
  - Status chips get light and dark pairs (values in the style panel / `DESIGN-heritage.md`).
  - `radius = { tag: 8, thumb: 10, ctl: 14, card: 20 }`; keep `pill` only if something still uses a true circle, otherwise remove. Circles use `width/2`.
- [x] **1.2 Theme access and the setting.** Add `store/themeSlice.ts` (or a small context) holding `mode: 'light' | 'dark' | 'system'`, saved with `@react-native-async-storage/async-storage` (already installed) under one key and loaded before first render so there is no flash of the wrong mode (keep the splash up until it is read). `useTheme()` resolves the active set from `mode` and `useColorScheme()`; also set `Appearance.setColorScheme` / status-bar style / `expo-system-ui` background to match. Write a jest test: default is system, saved choice wins, system change is followed only in System mode. Today screens import the static `color` object (42 files). Add `useTheme()` (reads `useColorScheme()`, returns the active set) and migrate by search/replace, `color.x` → `theme.color.x`, inside components. Static `StyleSheet.create` blocks that read colours must become `makeStyles(theme)` memoised per scheme. Do this component-by-component in Phases 2–3, not all at once; until a file is migrated it stays light.
- [x] **1.3 Font.** `npx expo install @expo-google-fonts/inter`; load Inter 400/600/700 once in `app/_layout.tsx` (replacing Nunito); update `components/ui/AppText.tsx` (`weight` prop keeps mapping to family names; never pass `fontWeight` in style). Remove `@expo-google-fonts/nunito` once nothing imports it. Update `components/__tests__/AppText.test.tsx`, `screens/__tests__/onboarding.test.tsx`, `welcome.intro.test.tsx`.
- [x] **1.4 Type scale.** Add to `theme`: title 34/700 tight (−1 tracking), cardLabel 22/700, price 17/700, body 15/400, secondary 13, eyebrow 12 caps (+0.14em), min size 12.
- [x] **1.5 Contrast test.** Extend `theme/__tests__/contrast.test.ts` to run every text pair in both sets plus all 6 status chips in both, and the input-border pair at 3:1. Prototype numbers are in the style panel; expect them to pass.
- [x] **1.6 `app.json`** `userInterfaceStyle` → `"automatic"` (the in-app setting then overrides it at runtime); set Android `backgroundColor` and splash to the cream value with a dark splash variant; status-bar style follows the resolved scheme.

## Phase 2 — Shared primitives (`components/ui/`, `components/tabBar`, `components/menu`)

Restyle once; the screens then mostly follow.

- [x] **2.1 `AppButton`**: height 52 (min 48), radius `ctl`, primary = brand fill + `onBrand` label, sentence-case labels, secondary = 1.5 px ink outline, destructive = 1.5 px danger outline. No pill shapes anywhere.
- [x] **2.2 `Field`**: height 52, radius `ctl`, 1 px field-border colour (≥3:1), label above in bold 14.
- [x] **2.3 `Card`**: radius `card`, 1 px line colour, no shadow (hairline style); keep `elevation` 0.
- [x] **2.4 `StatusChip`**: radius `tag`, dot + word, light/dark pairs.
- [x] **2.5 Stepper and Add button** (in `components/menu/MenuRow.tsx` and the cart row): 48 high, radius `ctl`; Add = 1.5 px link-green outline.
- [x] **2.6 Tab bar** (`components/tabBar/*`): radius `card`, hairline border, active item = soft-green (light) / brand-fill (dark) rounded-`ctl` highlight, labels 12 px, icons 22. Keep `TAB_BAR_HEIGHT`.
- [x] **2.7 New small primitives** if not present: `ScreenTitle` (optional eyebrow + 34/700 title), `PhotoCard` (photo, solid label row below, count, round 48 arrow button), `MealTabs` (text tabs, 2 px green underline), `LiveDot` ("Open · order before 6:30 am").
- [x] **2.8** Update `components/__tests__` and `screens/__tests__/buttonRoles.test.tsx` for any changed labels/roles. Do not change accessibility labels.

## Phase 3 — Screens (one task each; keep wording, props and behaviour)

For each: restyle to match the prototype in both modes, keep every existing state (loading, empty, error) restyled with the same tokens, run that screen's tests.

- [x] **3.1 Home** `screens/homeTab/home/home.screen.tsx`: eyebrow date, 34/700 title, `MealTabs`, `LiveDot`, two `PhotoCard`s, floating cart button (circle 56, count badge radius `tag`). Photos: bundle two **cropped** versions of `assets/…veg/nonveg` (top band, no baked-in lettering; the prototype uses the top 300 px of the 1280×720 originals at x≈250 and x≈330) at ≈724×300, JPEG q70, ≤ 60 KB each; update `scripts/asset-weight.sh` expectation if needed.
- [x] **3.2 Menu list** `screens/menuList/menuList.screen.tsx`: back row (48 high), title, sub line, dish rows (60 px thumb radius `thumb`, name, one-line description with ellipsis, bold price, Add/stepper), bottom "View cart" bar (radius `ctl`, ink fill, brand count disc). Dish thumbnails stay the remote thumbnails with placeholder; the prototype's local crops are only stand-ins.
- [x] **3.3 Cart** `screens/cart/cart.screen.tsx`: rows with thumb, stepper, trash (48 hit area), delivery card, sticky footer (total 30/700 + "Confirm order" primary button; label changes from all-caps to sentence case, update `cart.*.test.tsx`).
- [x] **3.4 Orders** `screens/orderStatus/orderStatus.screen.tsx`: eyebrow "RC Caterings", title, "Order history" link, order cards with `StatusChip`, Edit/Cancel as 48-high `ctl` buttons (keep the status gating from the guard tests).
- [x] **3.5 Payments** `screens/pendingPayments/pendingPayments.screen.tsx`: total card (light: deep green with white text; dark: brand fill with dark text), failed-delivery note banner (radius `ctl`), payment rows with `StatusChip`.
- [x] **3.6 Notifications** `screens/notifications/notifications.screen.tsx`: unread = tinted card + bold title + 10 px dot (not colour alone, add accessibility label "Unread"); icon disc 40 px circle.
- [x] **3.7 Profile** `screens/profile/profile.screen.tsx`: centred title, 80 px avatar circle, details card, rows (56 high; new third row **Appearance** showing the current choice and opening a small sheet with Light / Dark / System as radio rows; this is the only new wording in the redesign, so confirm the label before building), outlined Logout, **Delete Account** as danger text link (drop the "Danger zone" caption). Never confirm Delete Account while testing.
- [x] **3.8 Sign In** `screens/auth/login/login.screen.tsx` (+ `AuthLayout`): logo tile radius `ctl`, eyebrow, 44/700 title, fields, "Forgot Password?" (48 hit area), primary button, create-account link.

## Phase 4 — Verify

- [x] **4.1 Automated:** `npx tsc --noEmit` = 0 errors; `npx jest` green (baseline in the old spec: 18 suites / 175 tests; it has grown since, so compare with the count before you start); contrast test covers both modes; `scripts/asset-weight.sh` ≤ 1.5 MB.
- [x] **4.2 Grep gate:** no hard-coded hex colour or `fontSize` left in the eight screens or in `components/ui` (everything via theme).
- [x] **4.3 On device** (SM-A057F, Expo Go; follow `docs/superpowers/DEVICE-CHECKLIST-ui-refactor.md`, add a dark-mode pass): every screen in light and dark; flip the phone setting while the app is open; large-text setting at 130%; small phone width; check the Home scroll and Orders/Payments for jank against `docs/superpowers/perf-baseline.md` (no worse). *Done 2026-12-26 on the SM-A057F and the iPhone 16e simulator: every screen in both modes, live phone switch, 130% text, 320 dp width with 130% text. Jank: see the heritage section of perf-baseline.md.*
- [x] **4.4 Setting check:** switch Light → Dark → System on the device, kill and reopen the app (choice persists, no flash), change the phone setting while on System (follows) and while on Light/Dark (ignores). *Done 2026-12-26 on the SM-A057F: Light and Dark each survive a cold restart with the phone in the opposite mode and ignore phone changes; System follows; no wrong-mode frame seen (sampled about every 0.6 s).*
- [ ] **4.5 Screen-reader pass** with TalkBack on Home, Cart, Notifications (unread announced) and Sign In. *Partly done 2026-12-26: labels, roles and selected states read from the accessibility tree on the SM-A057F for Home, Cart, Notifications (each unread notice, and the tab count) and Sign In. Fixed: text inputs are now linked to their visible label. Open: listening with TalkBack switched on.*
- [x] **4.6 Side-by-side review:** screenshot each screen in both modes and compare to the prototype; list differences instead of silently fixing taste calls.

## Risks

- **Dark mode touches 42 files** that import static colours. Mitigation: Phase 1.2 hook plus per-screen migration; a half-migrated screen is light-only, never broken.
- **Font swap shifts every line width.** Inter is wider than Nunito; re-check long dish names, "Delivery failed" chip, and the stepper row on 360 px phones.
- **Photos:** the original veg/nonveg images contain baked-in lettering; always use the cropped versions.
- **Prototype data is placeholder** (dish names, prices, times, the person). Don't copy them into the app.
- **Not yet done / not verified:** no real-device check of the prototype was possible; Subframe and UXKIN reference searches were not available, so the direction is not compared with live reference apps.

## Out of scope for this plan

Order history, welcome/onboarding, sign-up, verify, password-reset restyle; Google sign-in; backend changes.
