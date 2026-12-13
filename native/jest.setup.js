// AsyncStorage needs its native module; tests use the library's own in-memory mock.
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

// expo-crypto's random numbers come from the phone; in tests use Node's
jest.mock('expo-crypto', () => ({ getRandomValues: (a) => require('node:crypto').getRandomValues(a) }));

// the screen tests compare with the current web app, so they use the prod settings (nothing is sent: all data is sample data)
process.env.EXPO_PUBLIC_APP_ENV ??= 'prod';

// Sentry never starts in tests; its calls are recorded so tests can check what the app would have logged.
jest.mock('@sentry/react-native', () => {
  const logger = { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() };
  const scope = { setTag: jest.fn(), setContext: jest.fn() };
  return {
    init: jest.fn(), wrap: (c) => c, addBreadcrumb: jest.fn(), captureException: jest.fn(), captureMessage: jest.fn(),
    setUser: jest.fn(), setTag: jest.fn(), withScope: (fn) => fn(scope), logger,
  };
});
