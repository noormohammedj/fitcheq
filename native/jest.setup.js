// AsyncStorage needs its native module; tests use the library's own in-memory mock.
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

// expo-crypto's random numbers come from the phone; in tests use Node's
jest.mock('expo-crypto', () => ({ getRandomValues: (a) => require('node:crypto').getRandomValues(a) }));

// the screen tests compare with the current web app, so they use the live settings (nothing is sent: all data is sample data)
process.env.EXPO_PUBLIC_APP_ENV ??= 'live';
