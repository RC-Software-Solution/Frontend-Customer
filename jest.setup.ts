// Native storage modules don't exist under Jest: replace them with in-memory fakes.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (k: string) => store.get(k) ?? null),
    setItemAsync: jest.fn(async (k: string, v: string) => void store.set(k, v)),
    deleteItemAsync: jest.fn(async (k: string) => void store.delete(k)),
    __store: store, // tests read/reset this directly
  };
});

// Screens read safe-area insets; the library ships a ready-made jest mock.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// RN 0.88 serves `AssetRegistry` from a private module that jest-expo's 'react-native/asset-registry' stub does not cover: reuse that stub so icon fonts "load".
jest.mock('react-native/src/private/assets/AssetRegistry', () => ({ AssetRegistry: jest.requireMock('react-native/asset-registry') }));

// Gesture-handler's native module doesn't exist under Jest.
require('react-native-gesture-handler/jestSetup');

// Web fonts need the native font loader, which never resolves under Jest: report them as loaded.
jest.mock('@expo-google-fonts/inter/useFonts', () => ({ useFonts: () => [true, null] }));

// Reanimated's worklets runtime is native-only under Jest (see the note at the top of components/ui/Skeleton.tsx): use the libraries' own jest mocks.
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

// Sentry's SDK is native, and its ESM build doesn't load under Jest: a stand-in that records calls
// (services/__tests__/sentry.test.ts checks them).
jest.mock('@sentry/react-native', () => ({ init: jest.fn(), captureException: jest.fn() }));

// Asks the navigator whether its screen is in front; screen tests render without one (components/__tests__/PhotoStatusBar.test.tsx tests the real thing).
jest.mock('@/components/ui/PhotoStatusBar', () => ({ PhotoStatusBar: () => null }));
