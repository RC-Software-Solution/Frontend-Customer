import React from 'react';
import { AppState, AppStateStatus, Linking, Text } from 'react-native';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SplashScreen from 'expo-splash-screen';
import { VersionGate } from '../VersionGate';
import { checkAppVersion, VERSION_CHECK_INTERVAL_MS } from '@/services/version/app-version';
import { API_CONFIG } from '@/services/config/api.config';

jest.mock('@/services/version/app-version', () => ({
  ...jest.requireActual('@/services/version/app-version'),
  checkAppVersion: jest.fn(),
}));
jest.mock('expo-splash-screen', () => ({ hideAsync: jest.fn(() => Promise.resolve()), preventAutoHideAsync: jest.fn() }));

const check = checkAppVersion as jest.MockedFunction<typeof checkAppVersion>;
const STORE_URL = 'https://apps.apple.com/app/id123';
const required = { kind: 'required' as const, minVersion: '2.0.0', updateUrl: STORE_URL };
const recommended = (latestVersion = '1.1.0') => ({ kind: 'recommended' as const, latestVersion, updateUrl: STORE_URL });

let onAppState: ((s: AppStateStatus) => void) | undefined;
let openURL: jest.SpyInstance;
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  check.mockResolvedValue({ kind: 'ok' });
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, fn: any) => {
    onAppState = fn;
    return { remove: jest.fn() } as any;
  });
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

const mount = () =>
  render(
    <VersionGate>
      <Text>The app</Text>
    </VersionGate>,
  );
const goBackground = () => act(() => onAppState?.('background'));
const comeBack = () => act(() => onAppState?.('active'));

it('renders the app straight away, before the check answers', async () => {
  check.mockReturnValue(new Promise(() => {}));
  await mount();
  expect(screen.getByText('The app')).toBeTruthy();
  expect(check).toHaveBeenCalledTimes(1);
});

describe('below the minimum version', () => {
  it('replaces the app with a blocking update screen whose button opens the store', async () => {
    check.mockResolvedValue(required);
    await mount();

    await waitFor(() => expect(screen.getByTestId('update-required')).toBeTruthy());
    expect(screen.queryByText('The app')).toBeNull();
    expect(screen.getByText('Please update RC Caterings')).toBeTruthy();
    expect(SplashScreen.hideAsync).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull(); // no way around it

    await fireEvent.press(screen.getByRole('button', { name: 'Update now' }));
    expect(openURL).toHaveBeenCalledWith(STORE_URL);
  });

  it('still blocks without an update link, and says where to update', async () => {
    check.mockResolvedValue({ kind: 'required', minVersion: '2.0.0' });
    await mount();
    await waitFor(() => expect(screen.getByTestId('update-required')).toBeTruthy());
    expect(screen.getByText(/Update it from (the App Store|Google Play)/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Update now' })).toBeNull();
  });
});

describe('below the latest version', () => {
  it('keeps the app and shows a note that opens the store', async () => {
    check.mockResolvedValue(recommended());
    await mount();
    await waitFor(() => expect(screen.getByTestId('update-note')).toBeTruthy());
    expect(screen.getByText('The app')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Update' }));
    expect(openURL).toHaveBeenCalledWith(STORE_URL);
  });

  it('closes the note and does not show it again for the same version', async () => {
    check.mockResolvedValue(recommended('1.1.0'));
    const first = await mount();
    await waitFor(() => expect(screen.getByTestId('update-note')).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByTestId('update-note')).toBeNull();
    await waitFor(async () => expect(await AsyncStorage.getItem(API_CONFIG.STORAGE_KEYS.UPDATE_NOTE_DISMISSED)).toBe('1.1.0'));
    await first.unmount();

    // Next launch, same latest version: stays closed
    await mount();
    await waitFor(() => expect(check).toHaveBeenCalledTimes(2));
    await act(async () => {});
    expect(screen.queryByTestId('update-note')).toBeNull();
  });

  it('shows the note again for a newer version', async () => {
    await AsyncStorage.setItem(API_CONFIG.STORAGE_KEYS.UPDATE_NOTE_DISMISSED, '1.1.0');
    check.mockResolvedValue(recommended('1.2.0'));
    await mount();
    await waitFor(() => expect(screen.getByTestId('update-note')).toBeTruthy());
  });
});

describe('fails open', () => {
  it('shows only the app when the check says ok (as it does when the request fails)', async () => {
    await mount();
    await waitFor(() => expect(check).toHaveBeenCalled());
    await act(async () => {});
    expect(screen.getByText('The app')).toBeTruthy();
    expect(screen.queryByTestId('update-required')).toBeNull();
    expect(screen.queryByTestId('update-note')).toBeNull();
  });

  it('shows only the app when the check itself throws', async () => {
    check.mockRejectedValue(new Error('boom'));
    await mount();
    await waitFor(() => expect(console.warn).toHaveBeenCalled());
    expect(screen.getByText('The app')).toBeTruthy();
  });
});

describe('returning to the foreground', () => {
  it('checks again only after the interval, and can then block', async () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    await mount();
    await waitFor(() => expect(check).toHaveBeenCalledTimes(1));

    now.mockReturnValue(1_000_000 + VERSION_CHECK_INTERVAL_MS - 1);
    await goBackground();
    await comeBack();
    expect(check).toHaveBeenCalledTimes(1);

    check.mockResolvedValue(required);
    now.mockReturnValue(1_000_000 + VERSION_CHECK_INTERVAL_MS);
    await goBackground();
    await comeBack();
    expect(check).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.getByTestId('update-required')).toBeTruthy());
  });
});
