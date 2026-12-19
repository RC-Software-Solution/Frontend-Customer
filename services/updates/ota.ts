// Over-the-air updates (M6, EAS Update).
//
// Native expo-updates does the launch check itself (app.json updates.checkAutomatically ON_LOAD with
// fallbackToCacheTimeout 0): it starts the app from what it already has, downloads any newer update for this
// runtime in the background, and starts the next cold launch from it. Customers often leave the app in the
// background for days, so this also looks again when the app comes back to the foreground (at most every few
// hours) and downloads what it finds for the next cold start. It never reloads a running app.
import * as Updates from 'expo-updates';
import { useForegroundCheck } from '../hooks/useForegroundCheck';

export const OTA_CHECK_INTERVAL_MS = 4 * 60 * 60 * 1000;

export type OtaResult = 'skipped' | 'none' | 'downloaded';

/** Downloads a newer update, if the update server has one, for the next cold start. */
export async function fetchPendingUpdate(): Promise<OtaResult> {
  // Off in development and in Expo Go, and on a build without an update URL
  if (__DEV__ || !Updates.isEnabled) return 'skipped';
  const check = await Updates.checkForUpdateAsync();
  if (!check.isAvailable) return 'none';
  await Updates.fetchUpdateAsync();
  return 'downloaded';
}

export function useOtaUpdates() {
  // The launch check is the native one, so only the foreground returns run here.
  useForegroundCheck(fetchPendingUpdate, { minIntervalMs: OTA_CHECK_INTERVAL_MS, onLaunch: false });
}
