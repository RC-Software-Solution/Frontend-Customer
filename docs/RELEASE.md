# Releasing the RC customer app

Commands are bash (Git Bash on Windows). Builds run on EAS; `android/` and `ios/` are generated from `app.json`
(Continuous Native Generation) and are not committed.

## Current identity and build setup
- App name `RC Caterings`, slug `rc-customer`, scheme `rccustomer`, iOS bundle id `com.rcdelivery.customer`.
- Android package: `app.json` still says `com.company.rc.customer` (see the one-time list). The store package is
  `com.rcdelivery.customer`.
- `eas.json` profiles (both pin Node `24.22.1`, `appVersionSource` is `remote`):
  - `preview`: internal distribution, Android APK, `EXPO_PUBLIC_API_URL=https://api-staging.rcdelivery.com/api`,
    update channel `preview`.
  - `production`: store builds, build numbers auto-increment, `EXPO_PUBLIC_API_URL=https://api.rcdelivery.com/api`,
    update channel `production`.
- Over-the-air updates: `expo-updates` with EAS Update, configured in `app.config.ts`. `runtimeVersion` uses the
  `appVersion` policy, so a build of `expo.version` 1.2.0 only takes updates published for 1.2.0. See [Over-the-air updates](#over-the-air-updates).
- Minimum version: on launch and on returning to the foreground (at most every 4 h) the app asks
  `GET /api/users/app-version?app=customer&platform=ios|android`. Below `min_version` it shows a blocking "Please
  update" screen, below `latest_version` a note the customer can close. Any failure lets the app carry on.
- Error and crash reporting (go-live O1): `@sentry/react-native` with its Expo config plugin, **off unless
  `EXPO_PUBLIC_SENTRY_DSN` is set** when the bundle is built (`services/monitoring/sentry.ts`). `eas.json` sets
  `EXPO_PUBLIC_SENTRY_ENVIRONMENT` (`staging` for preview, `production`); the DSN is not set yet. No screenshots, view
  hierarchy, touch breadcrumbs, tracing or replay, and every event is scrubbed of names, phones, emails and addresses
  (`services/monitoring/sentryScrub.ts`). Source maps upload during EAS builds only when `SENTRY_AUTH_TOKEN` and
  `SENTRY_ORG` are set; without them builds still succeed and crash stacks stay minified. The Sentry projects, alerts
  and a test error are described in the Backend's `docs/deploy/SENTRY.md`.
- `scripts/check-bundle.mjs <dir> <expectedApiUrl>` scans every `.js`, `.hbc`, `.bundle` and `.jsbundle` file under `<dir>` for LAN IPs,
  `127.0.0.1`, `[API_CLIENT]` debug logs and private keys, and checks that the expected API URL was inlined.

## One-time setup (before the first store upload, except where a step says otherwise)
None of these is done yet. Tick each item and write the date.

- [ ] Firebase: register the Android app `com.rcdelivery.customer` in the Firebase project, download its
  `google-services.json`, and in the same commit replace `google-services.json` and set `android.package` in `app.json`
  to `com.rcdelivery.customer`. The two must change together: the Google Services Gradle plugin fails when the package
  has no matching client in the file. Date: ____
- [ ] EAS project: `npx eas-cli@latest init` creates `<owner>/rc-customer` and writes `extra.eas.projectId` into `app.json`.
  Owner: ____
- [ ] EAS Update: nothing more to run. `app.config.ts` builds `updates.url` (`https://u.expo.dev/<projectId>`) from
  the `extra.eas.projectId` that `init` wrote, and sets `runtimeVersion` (`appVersion`) and the update settings; the
  `eas.json` profiles already name their channels. Do not run `eas update:configure`: it would try to write the same
  settings into `app.json`. Until `init` has run, the URL is a placeholder and `app.config.ts` refuses every EAS build,
  because a binary built that way could never receive an update. Check with `npx expo config --type public` that
  `updates.url` ends in the real id. The free plan covers a limited number of monthly updated users: check
  expo.dev/pricing before launch. Date: ____
- [ ] Minimum-version policy: once the app is in both stores, set the user-service environment variables
  `APP_UPDATE_URL_CUSTOMER_IOS` (App Store link) and `APP_UPDATE_URL_CUSTOMER_ANDROID` (Play link), and leave
  `APP_MIN_VERSION_CUSTOMER_<PLATFORM>` unset (it defaults to `0.0.0`, which never blocks). Without an update URL the
  "Please update" screen has no button and tells the customer to update from the store.
- [ ] Credentials: let EAS generate the Android upload key and the iOS distribution certificate and profile. Store the
  Android upload-key backup and the App Store Connect API key in the company password manager. Turn Play App Signing on.
- [ ] Firebase Android API key: restrict it to `com.rcdelivery.customer` and the EAS upload-key SHA-1 (`eas credentials`,
  available as soon as the upload key exists). Date: ____
- [ ] Versions: `npx eas-cli@latest build:version:set` for each platform if the stores already hold builds of this app
  (remote build numbers must start above them).
- [ ] Submit config: fill `submit.production` in `eas.json` (Play service-account key path and track `internal`;
  App Store Connect app id and API key). It is `{}` today, so `eas submit` will prompt or fail until this is done.
- [ ] Push: upload the FCM V1 service-account key and the APNs key to EAS.
- [ ] Push in the app: switch the app from native device tokens (`getDevicePushTokenAsync` in
  `services/push/push.service.ts`) to Expo push tokens, which needs the EAS `projectId` above. Accepting both token
  types is only on the unmerged Backend branch `chore/customer-readiness`; merge and deploy that branch before the app
  sends Expo tokens. Until this ships, iOS devices register an APNs token that the backend cannot deliver through FCM, so
  iOS push does not work.
- [ ] After the first upload to Play Console: add the Play App Signing SHA-1 (Play Console > App integrity > App signing)
  to the same Firebase API key restriction. That fingerprint exists only once the app is in Play, so this cannot be done
  before the first upload. Date: ____
- [ ] Backend: the customer-readiness changes (1 h customer access tokens via `CUSTOMER_ACCESS_TOKEN_TTL`, server-side
  password rule, account deletion that removes personal data, no password hashes or internal errors in responses,
  Expo push delivery) are on the Backend branch `chore/customer-readiness`. Merge and deploy it to staging and production
  before the first store build points at them.
- [ ] Backend, right after that deploy: anonymise accounts deleted before it. Rows already at `status = 'deleted'` still
  hold the person's name, email, phone and address, and signing up again with that email would reactivate them. Run once
  on staging, then production, after a backup (the `id`, `role`, dates and orders stay):
  ```sql
  UPDATE users SET
    full_name = 'Deleted user',
    email = CONCAT('deleted-', id, '@deleted.invalid'),
    phone = NULL, address = NULL, fcm_token = NULL, refresh_token = NULL,
    password_reset_token = NULL, password_reset_expires = NULL,
    password = '!deleted',
    rejection_reason = IF(role = 'customer', NULL, rejection_reason),
    blocked_reason = IF(role = 'customer', NULL, blocked_reason)
  WHERE status = 'deleted' AND email NOT LIKE 'deleted-%@deleted.invalid';
  ```
  `'!deleted'` is not a bcrypt hash (bcrypt hashes are 60 characters starting `$2`), and `bcryptjs.compare` returns
  false for every password against it, so nobody can sign in to these rows. That needs no per-row random hash from a
  one-off script; new deletions keep using a random hash. Check afterwards that
  `SELECT COUNT(*) FROM users WHERE status = 'deleted' AND email NOT LIKE 'deleted-%@deleted.invalid'` returns 0. Date: ____
- [ ] Rotate the backend signing key (`private.pem`) before launch.
- [ ] Sentry (go-live O1), once the owner has the account (Backend `docs/deploy/SENTRY.md`): create the `rc-customer`
  project (React Native). Put its DSN in `eas.json` as `EXPO_PUBLIC_SENTRY_DSN` in both build profiles' `env` (a DSN is
  not a secret; it only allows sending events). For readable stack traces, add `SENTRY_AUTH_TOKEN` (an organization
  token with source-map upload rights, visibility "Secret") and `SENTRY_ORG` as EAS environment variables for both
  environments: `npx eas-cli@latest env:create`. A token without `SENTRY_ORG` stops the build with a clear error. Then
  update the Store listing answers below (crash data). Date: ____
- [ ] Web account-deletion page live (see Store listing answers). Google Play rejects the listing without it.

## Every release
This is the store-build release. For a JavaScript-only fix, see [Over-the-air updates](#over-the-air-updates) first.

1. `git switch main && git pull`, CI green on the commit.
2. Bump `expo.version` in `app.json` for every store release (build numbers increment automatically). It is also the
   update runtime, so it must change whenever native code changes (see below). Tag the commit `v<version>`: an OTA fix
   for this release is published from that tag.
3. Register each iPhone that will install the internal build: `npx eas-cli@latest device:create`. An ad-hoc build only
   installs on devices already in its provisioning profile, so register them before this build (a device added later
   needs a new build). Then `npx eas-cli@latest build --profile preview --platform all` and run the smoke list below on
   one Android phone and one iPhone.
4. Store build: `npx eas-cli@latest build --profile production --platform all`.
5. Scan the store artifacts. Each command must print `bundle clean`.
   - Android: download the `.aab`, then
     `unzip -o app.aab 'base/assets/index.android.bundle' -d aab && node scripts/check-bundle.mjs aab https://api.rcdelivery.com/api`.
   - iOS: download the `.ipa`, then
     `unzip -o app.ipa 'Payload/*.app/main.jsbundle' -d ipa && node scripts/check-bundle.mjs ipa https://api.rcdelivery.com/api`.
6. Submit: `npx eas-cli@latest submit --profile production --platform all --latest` (needs `submit.production`, see above).
7. Android: promote internal -> production with a staged rollout (10%, then 50%, then 100% after 48 h without new
   crashes in Play vitals). iOS: phased release on.

8. After the new version is live in both stores, set `APP_LATEST_VERSION_CUSTOMER_IOS` and `..._ANDROID` on the
   user service so older versions see the "new version" note. Raise `APP_MIN_VERSION_CUSTOMER_<PLATFORM>` only to
   force an upgrade (an API change old versions cannot handle, a serious bug), and only once the version it names is
   live in that store. The server caches the answer for 5 minutes; apps check at most every 4 h while running.

## Over-the-air updates
EAS Update ships a new JavaScript bundle and assets to installed builds without store review.

How the app takes an update: on every cold start `expo-updates` starts from what it already has (it never waits on the
network) and checks the update server in the background (`updates.checkAutomatically: ON_LOAD`,
`fallbackToCacheTimeout: 0`). The app also checks when it returns to the foreground, at most every 4 h
(`services/updates/ota.ts`). A downloaded update is used from the next cold start; the running app is never reloaded.
If an update crashes on launch, `expo-updates` falls back to the previous working bundle by itself.

### `eas update` or a store build?
| Change | Ship with |
|---|---|
| Screens, styles, text, business logic, API calls, JS-only npm packages, images bundled by `require` | `eas update` |
| Adding, removing or upgrading a package with native code (`expo-*`, `react-native-*`), an Expo SDK upgrade | store build, bump `expo.version` |
| `app.json` native settings: plugins, permissions, icon, splash, bundle id or package, `scheme`; the `updates` or `runtimeVersion` settings in `app.config.ts` | store build, bump `expo.version` |
| `google-services.json`, push credentials, anything under `ios/` or `android/` after prebuild | store build, bump `expo.version` |
| A fix that needs a new backend version too | deploy the backend first (old builds must keep working), then `eas update` |

Not sure? `npx expo install --check` and `git diff v<version> -- package.json app.json` show native changes. When in
doubt, make a store build.

Why `appVersion` and not `fingerprint`: the fingerprint is a hash of the native project computed on the machine that
runs `eas update`, and it must match the one EAS computed when it built the binary. A different `node_modules`, OS or
package-manager state between a laptop and the EAS builder gives a different hash, and the update silently reaches no
one. `appVersion` is predictable and is the same number the minimum-version check compares. The cost is the rule in the
table: a native change without a version bump would send new JavaScript to a binary missing its native code, so bump
the version for every store build.

### Publishing an update
1. Commit the fix on the release it targets. For the version in the stores, branch from its tag (`v<version>`) if
   `main` already has native changes; `expo.version` must equal the store version or nobody receives the update.
2. Tests and lint green.
3. Preview first: `npm run ota-update -- preview "<what changed>"` (`scripts/ota-update.mjs`). It bundles with the profile's
   `EXPO_PUBLIC_API_URL` from `eas.json` (`eas update` does not read the build env, and a bundle without the https URL
   refuses to start), runs `scripts/check-bundle.mjs` on it, then uploads that bundle to the `preview` channel with
   `--environment preview`. It passes every `env` value of the profile, so the Sentry DSN and environment are inlined
   like in the store build. With `SENTRY_AUTH_TOKEN` and `SENTRY_ORG` exported it also uploads the update's source maps
   to Sentry (`sentry-expo-upload-sourcemaps`); without them it says so and skips that step. Cold-start a preview build twice (the first start downloads, the second runs the update)
   and check the fix.
4. Production, staged: `npm run ota-update -- production "<what changed>" --rollout-percentage 10`, watch
   for an hour, then raise it with `npx eas-cli@latest update:edit` (or republish at 100%).
   `--dry-run` builds and scans without uploading, and needs no Expo account.

### Rolling an update back
`npx eas-cli@latest update:rollback` (choose the channel and the update): phones go back to the previous update, or to
the bundle inside the build. Then publish the fixed update as above.

## Smoke list (release build, real devices)
Sign up, sign in, browse today's menu, add to cart, place an order, see it in Orders, cancel it, receive a push
(foreground, background, killed), change password, log out (no more pushes), sign in again, delete a test account.
Also check: a release build started with an `http://` API URL refuses to start; with `min_version` above the build's
version the app shows "Please update" and its button opens the store; with `latest_version` above it a note appears and
stays closed after closing it; with the app-version endpoint down the app works normally; an update published to the
build's channel is running after two cold starts; the app recovers from a crash screen
via the error boundary; with a Sentry DSN set, a deliberate error (Backend `docs/deploy/SENTRY.md`) shows up in the
`rc-customer` project with no name, phone or address in it; the session survives past one hour (silent token refresh); the keyboard does not cover inputs.

## Rollback
JavaScript problem: roll the update back or publish a fixed one (see [Over-the-air updates](#over-the-air-updates)).
Native problem, or a bad store build: Android: halt the staged rollout in the Play Console; ship a fixed build with a
higher version. iOS: pause the phased release; submit a fixed build (request expedited review if customers are
blocked). Never reuse a build number.

## Store listing answers
Based on what the app sends today: sign-up sends full name, email, phone and a typed delivery address ("Location");
sign-up and sign-in both send the device push token; orders and their payment status are stored by the backend. The app has no
analytics, advertising, location permission or in-app payment. Crash reporting (Sentry) is built in but sends nothing
until `EXPO_PUBLIC_SENTRY_DSN` is set; the answers below include it for when it is on. Re-check this list when any of that changes.
Items marked "confirm before submitting" are not established from the code.

- Privacy policy URL: ____ (must list name, email, phone, delivery address, order history, device push token;
  purpose: providing the service; not sold or shared; encrypted in transit; how to delete the account).
- Account deletion: in the app (Profile > Delete Account, confirmed by typing `DELETE`) and on the web at ____
  (Google Play requires a web link too). Deletion replaces the name and email with placeholders, clears phone,
  address, push token and sessions, and overwrites the password with the hash of a random value; the account row and
  order records are kept for accounting.
- Google Play Data safety: personal info (name, email, phone, address), app activity (order history; confirm before
  submitting whether Play wants this under "App activity" or "Financial info > purchase history"), device or other IDs
  (push token); collected, not shared; required for the service; encrypted in transit; deletion available.
  With Sentry on, add App info and performance: crash logs and diagnostics (device model, OS and app version, the
  error and its stack), plus a random install id Sentry generates (device or other IDs); collected for app
  functionality and analytics (crash diagnosis), not shared (Sentry is a service provider), not linked to the account.
- App Store privacy labels: Contact Info (name, email, phone, physical address) and Purchases (order history),
  linked to the user, used for App Functionality; no tracking. Confirm before submitting whether the push token needs
  declaring (Apple's "Device ID" usually means advertising or vendor IDs, which the app does not read).
  With Sentry on, add Diagnostics: Crash Data and Other Diagnostic Data, not linked to the user, used for App
  Functionality; no tracking.
- App Review notes: demo customer account `____ / ____` with an active delivery area. The app has no in-app payment;
  orders are paid outside the app (confirm before submitting: cash on delivery), so there is nothing to purchase in it.
- Export compliance: HTTPS only (`ios.config.usesNonExemptEncryption: false` in `app.json`).
- Content rating questionnaire: food ordering, no user-generated content, no gambling.

## Blanks to fill with the account owner
Privacy policy URL, web deletion page URL (a simple page on the company site with a form or an email address),
demo account, EAS owner, Firebase registration and API-key restriction dates. The web deletion page must be live
before the first Play submission.
