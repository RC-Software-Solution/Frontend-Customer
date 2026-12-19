// Error and crash reporting with Sentry (go-live O1). OFF unless EXPO_PUBLIC_SENTRY_DSN is set when the bundle is
// built: without it Sentry.init is never called and nothing is sent.
//
// Bundle-time env (eas.json build.<profile>.env, or the shell for a local build):
//   EXPO_PUBLIC_SENTRY_DSN          the "rc-customer" project's DSN (empty = off)
//   EXPO_PUBLIC_SENTRY_ENVIRONMENT  staging (preview profile) or production
// The release and dist come from the native app (bundle id, version, build number), so OTA updates of one store
// build report under the same release; their source maps are matched by debug id (metro.config.js).
//
// No screenshots, view hierarchy, touch breadcrumbs, tracing, profiling or session replay: each of those can show
// a name, phone or address. Every event and breadcrumb goes through ./sentryScrub.
import * as Sentry from '@sentry/react-native';
import { scrubBreadcrumb, scrubEvent } from './sentryScrub';

export interface SentryEnv {
  dsn?: string;
  environment?: string;
}

// Written out in full so babel-preset-expo inlines the values into the bundle
const BUNDLE_ENV: SentryEnv = {
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
  environment: process.env.EXPO_PUBLIC_SENTRY_ENVIRONMENT,
};

let enabled = false;

/** Call once, before the first render. Returns true when reporting is on. */
export function initSentry(env: SentryEnv = BUNDLE_ENV): boolean {
  const dsn = env.dsn?.trim();
  if (enabled || !dsn) return enabled;
  Sentry.init({
    dsn,
    environment: env.environment || (__DEV__ ? 'development' : 'production'),
    sendDefaultPii: false,
    attachScreenshot: false,
    attachViewHierarchy: false,
    enableUserInteractionTracing: false,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    maxBreadcrumbs: 50,
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
  });
  enabled = true;
  return true;
}

/** Report an error the app caught itself (the root error screen). No-op when Sentry is off. */
export function reportError(error: unknown) {
  if (enabled) Sentry.captureException(error);
}
