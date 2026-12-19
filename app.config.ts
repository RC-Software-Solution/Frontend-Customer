import type { ConfigContext, ExpoConfig } from 'expo/config';

// One-time setup (needs the owner's Expo account): `npx eas-cli@latest init` writes the project id into app.json under
// expo.extra.eas.projectId (or set EAS_PROJECT_ID). Until then updates.url points at this placeholder. Same scheme as the
// Delivery app. See docs/RELEASE.md.
export const EAS_PROJECT_ID_PLACEHOLDER = 'EAS_PROJECT_ID';
export const SENTRY_PROJECT_DEFAULT = 'rc-customer';

// A tester or store build must never be bundled against a missing or plaintext API URL, nor ship with an update URL
// that points nowhere (it would never receive an over-the-air fix).
// EAS sets EAS_BUILD_PROFILE (and the profile's env from eas.json) while it evaluates this file.
export default ({ config }: ConfigContext): ExpoConfig => {
  // Destructured, not read as process.env.EXPO_PUBLIC_API_URL: Jest's babel-preset-expo would inline that literal at
  // transform time. Node evaluates this file, so nothing here is bundled.
  const { EAS_BUILD_PROFILE: profile, EXPO_PUBLIC_API_URL: url = '', EAS_PROJECT_ID } = process.env;
  if (profile && !url.startsWith('https://')) {
    throw new Error(`EAS profile "${profile}" needs EXPO_PUBLIC_API_URL to be an https:// URL (got "${url}")`);
  }

  // O1 error reporting. The Sentry config plugin uploads source maps and native debug files during a native build, which
  // needs SENTRY_AUTH_TOKEN (an EAS secret). Without the token the upload is switched off and the build still succeeds;
  // crash stack traces are then minified. Reporting itself depends only on EXPO_PUBLIC_SENTRY_DSN (docs/RELEASE.md).
  const { SENTRY_AUTH_TOKEN, SENTRY_ORG, SENTRY_PROJECT = SENTRY_PROJECT_DEFAULT } = process.env;
  if (SENTRY_AUTH_TOKEN && !SENTRY_ORG) {
    throw new Error('SENTRY_AUTH_TOKEN is set but SENTRY_ORG is not: set both to upload source maps (docs/RELEASE.md)');
  }
  const sentryPlugin: [string, Record<string, unknown>] = [
    '@sentry/react-native/expo',
    { ...(SENTRY_ORG ? { organization: SENTRY_ORG } : null), project: SENTRY_PROJECT, url: 'https://sentry.io/', disableAutoUpload: !SENTRY_AUTH_TOKEN },
  ];

  const projectId: string = config.extra?.eas?.projectId ?? EAS_PROJECT_ID ?? EAS_PROJECT_ID_PLACEHOLDER;
  if (profile && projectId === EAS_PROJECT_ID_PLACEHOLDER) {
    throw new Error(`EAS profile "${profile}" needs the EAS project id: run eas init (docs/RELEASE.md)`);
  }

  return {
    ...config,
    plugins: [...(config.plugins ?? []), sentryPlugin],
    // M6. An update reaches only builds of the same `version`, so bump `version` in app.json for every store build
    // (native changes need one). It is also the version the minimum-version check (M7) compares.
    runtimeVersion: { policy: 'appVersion' },
    updates: {
      url: `https://u.expo.dev/${projectId}`,
      // Check on every cold start in the background and run what was downloaded on the next one: start-up never waits
      // for the network. services/updates/ota.ts also checks on returning to the foreground.
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 0,
    },
    // Only a real id goes into extra (expo-notifications and EAS read it).
    ...(projectId !== EAS_PROJECT_ID_PLACEHOLDER ? { extra: { ...config.extra, eas: { ...config.extra?.eas, projectId } } } : null),
  } as ExpoConfig;
};
