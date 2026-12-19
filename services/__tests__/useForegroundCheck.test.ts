import { AppState, AppStateStatus } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useForegroundCheck } from '../hooks/useForegroundCheck';

let onAppState: ((s: AppStateStatus) => void) | undefined;
const remove = jest.fn();
beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_t, fn: any) => {
    onAppState = fn;
    return { remove } as any;
  });
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

const HOUR = 3_600_000;

it('with onLaunch false, waits for the first return to the foreground', async () => {
  const check = jest.fn();
  await renderHook(() => useForegroundCheck(check, { minIntervalMs: HOUR, onLaunch: false }));
  expect(check).not.toHaveBeenCalled();
  await act(() => onAppState?.('background'));
  await act(() => onAppState?.('active'));
  await waitFor(() => expect(check).toHaveBeenCalledTimes(1));
});

it('ignores changes that are not a return to the foreground', async () => {
  const check = jest.fn();
  await renderHook(() => useForegroundCheck(check, { minIntervalMs: 0, onLaunch: false }));
  await act(() => onAppState?.('inactive'));
  await act(() => onAppState?.('background'));
  expect(check).not.toHaveBeenCalled();
});

it('swallows a failing check', async () => {
  const check = jest.fn(() => {
    throw new Error('boom');
  });
  await renderHook(() => useForegroundCheck(check, { minIntervalMs: HOUR }));
  await waitFor(() => expect(console.warn).toHaveBeenCalledWith('Background check failed:', 'boom'));
});

it('stops listening on unmount', async () => {
  const hook = await renderHook(() => useForegroundCheck(jest.fn(), { minIntervalMs: HOUR }));
  await hook.unmount();
  expect(remove).toHaveBeenCalled();
});
