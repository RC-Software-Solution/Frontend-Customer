// Minimum-version check (M7), app side.
//
// GET {API}/api/users/app-version?app=customer&platform=ios|android (public) answers
// { app, platform, min_version, latest_version, update_url }. Below min_version the app is blocked behind an
// update screen; below latest_version it shows a note the customer can close. min_version 0.0.0 never blocks.
//
// It fails open: no answer, a slow answer, an error or a malformed answer all mean "carry on". An outage of
// this endpoint must never lock customers out of ordering.
import axios from 'axios';
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Application from 'expo-application';
import { API_CONFIG } from '../config/api.config';
import { isOlder, parseVersion } from '../utils/semver';

export const VERSION_CHECK_TIMEOUT_MS = 5000;
export const VERSION_CHECK_INTERVAL_MS = 4 * 60 * 60 * 1000;

export type AppVersionPolicy = {
  app: string;
  platform: string;
  min_version: string;
  latest_version: string;
  update_url?: string | null;
};

export type VersionVerdict =
  | { kind: 'ok' }
  | { kind: 'required'; minVersion: string; updateUrl?: string }
  | { kind: 'recommended'; latestVersion: string; updateUrl?: string };

const OK: VersionVerdict = { kind: 'ok' };

/**
 * The version the customer installed from the store. In Expo Go the native version is Expo Go's own, so use the
 * app.json version there.
 */
export function installedVersion(): string | null {
  const expoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
  return (expoGo ? null : Application.nativeApplicationVersion) ?? Constants.expoConfig?.version ?? null;
}

// Only a store or web link: nothing else from the response is ever opened.
function safeUpdateUrl(url: unknown): string | undefined {
  return typeof url === 'string' && /^(https:|itms-apps:|market:)/i.test(url) ? url : undefined;
}

/** What to do for `installed` under `policy`. Anything unexpected is OK (fail open). */
export function evaluateVersion(installed: string | null, policy: Partial<AppVersionPolicy> | null | undefined): VersionVerdict {
  if (!policy || !parseVersion(installed)) return OK;
  const updateUrl = safeUpdateUrl(policy.update_url);
  if (isOlder(installed, policy.min_version)) return { kind: 'required', minVersion: policy.min_version!, updateUrl };
  if (isOlder(installed, policy.latest_version)) return { kind: 'recommended', latestVersion: policy.latest_version!, updateUrl };
  return OK;
}

/** The server's policy for this platform, or null when it can't be had in time. */
export async function fetchVersionPolicy(platform: 'ios' | 'android'): Promise<AppVersionPolicy | null> {
  try {
    const res = await axios.get(`${API_CONFIG.BASE_URLS.USER_SERVICE}/users/app-version`, {
      params: { app: 'customer', platform },
      timeout: VERSION_CHECK_TIMEOUT_MS,
      headers: { Accept: 'application/json' },
    });
    return res.data && typeof res.data === 'object' ? res.data : null;
  } catch (e: any) {
    console.warn('App version check failed, carrying on:', e?.message ?? e);
    return null;
  }
}

export async function checkAppVersion(): Promise<VersionVerdict> {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return OK;
  const policy = await fetchVersionPolicy(Platform.OS);
  return evaluateVersion(installedVersion(), policy);
}
