import React from 'react';
import { Appearance, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider, useTheme, useThemeMode } from '../ThemeProvider';

let mockSystem: 'light' | 'dark' = 'light';
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: () => mockSystem }));
jest.mock('expo-system-ui', () => ({ setBackgroundColorAsync: jest.fn(async () => {}) }));

const Probe = () => {
  const { scheme } = useTheme();
  const { mode, setMode } = useThemeMode();
  return (
    <>
      <Text>{`${mode}/${scheme}`}</Text>
      <Text onPress={() => setMode('dark')}>pick dark</Text>
      <Text onPress={() => setMode('system')}>pick system</Text>
    </>
  );
};
const app = () => <ThemeProvider><Probe /></ThemeProvider>;

beforeEach(async () => {
  mockSystem = 'light';
  await AsyncStorage.clear();
  jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

test.each(['light', 'dark'] as const)('with nothing saved it follows the phone (%s)', async (phone) => {
  mockSystem = phone;
  await render(app());
  expect(await screen.findByText(`system/${phone}`)).toBeTruthy();
});

test('a saved choice wins over the phone', async () => {
  mockSystem = 'dark';
  await AsyncStorage.setItem('theme_mode', 'light');
  await render(app());
  expect(await screen.findByText('light/light')).toBeTruthy();
});

test('a change on the phone is followed in System mode only', async () => {
  const { rerender } = await render(app());
  await screen.findByText('system/light');
  mockSystem = 'dark';
  await rerender(app());
  expect(screen.getByText('system/dark')).toBeTruthy();

  await fireEvent.press(screen.getByText('pick dark'));
  mockSystem = 'light';
  await rerender(app());
  expect(screen.getByText('dark/dark')).toBeTruthy();
});

test('a choice is saved, and handed to the native side', async () => {
  await render(app());
  await fireEvent.press(await screen.findByText('pick dark'));
  expect(await AsyncStorage.getItem('theme_mode')).toBe('dark');
  expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('dark');
  await fireEvent.press(screen.getByText('pick system'));
  expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('auto');
});

test('nothing renders until the choice is read, so the wrong colours never flash', async () => {
  let answer: (v: string | null) => void = () => {};
  jest.spyOn(AsyncStorage, 'getItem').mockReturnValueOnce(new Promise((r) => { answer = r; }));
  await render(app());
  expect(screen.queryByText(/light|dark/)).toBeNull();
  await act(async () => answer('dark'));
  expect(screen.getByText('dark/dark')).toBeTruthy();
});

test.each([
  ['an unknown saved value', () => AsyncStorage.setItem('theme_mode', 'sepia')],
  ['unreadable storage', async () => { jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk')); }],
])('%s falls back to System', async (_name, arrange) => {
  await arrange();
  await render(app());
  expect(await screen.findByText('system/light')).toBeTruthy();
});
