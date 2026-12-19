import type { ConfigContext, ExpoConfig } from 'expo/config';

// Written into app.json until `eas init` + `eas update:configure` replace it with the real project id (docs/RELEASE.md).
export const UPDATES_URL_PLACEHOLDER = 'https://u.expo.dev/EAS_PROJECT_ID';

// A tester or store build must never be bundled against a missing or plaintext API URL, nor ship with an update URL
// that points nowhere (it would never receive an over-the-air fix).
// EAS sets EAS_BUILD_PROFILE (and the profile's env from eas.json) while it evaluates this file.
export default ({ config }: ConfigContext): ExpoConfig => {
  // Destructured, not read as process.env.EXPO_PUBLIC_API_URL: Jest's babel-preset-expo would inline that literal at
  // transform time. Node evaluates this file, so nothing here is bundled.
  const { EAS_BUILD_PROFILE: profile, EXPO_PUBLIC_API_URL: url = '' } = process.env;
  if (profile && !url.startsWith('https://')) {
    throw new Error(`EAS profile "${profile}" needs EXPO_PUBLIC_API_URL to be an https:// URL (got "${url}")`);
  }
  if (profile && config.updates?.url === UPDATES_URL_PLACEHOLDER) {
    throw new Error(
      `EAS profile "${profile}" needs a real updates.url in app.json: run eas init, then eas update:configure (docs/RELEASE.md)`,
    );
  }
  return config as ExpoConfig;
};
