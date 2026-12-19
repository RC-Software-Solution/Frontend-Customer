// Expo's default Metro config, plus Sentry's (go-live O1): each bundle gets a debug id, so the source maps uploaded for
// a store build or an OTA update match its crash reports. And only the string constants of @sentry/conventions'
// attribute table are bundled (scripts/sentry-slim-conventions.js).
const { getSentryExpoConfig } = require('@sentry/react-native/metro');
const { withSlimSentryConventions } = require('./scripts/sentry-slim-conventions');

module.exports = withSlimSentryConventions(getSentryExpoConfig(__dirname), __dirname);
