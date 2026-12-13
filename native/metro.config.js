// Expo's default Metro config, plus Sentry's, which stamps each bundle with an id so crash stack traces can be matched to source maps.
const { getSentryExpoConfig } = require('@sentry/react-native/metro');
module.exports = getSentryExpoConfig(__dirname);
