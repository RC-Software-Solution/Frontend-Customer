import * as Updates from 'expo-updates';
import { fetchPendingUpdate } from '../updates/ota';

jest.mock('expo-updates', () => ({
  isEnabled: true,
  checkForUpdateAsync: jest.fn(),
  fetchUpdateAsync: jest.fn(),
  reloadAsync: jest.fn(),
}));

const updates = Updates as jest.Mocked<typeof Updates>;
const g = globalThis as any;
let savedDev: boolean;
beforeEach(() => {
  jest.clearAllMocks();
  savedDev = g.__DEV__;
  g.__DEV__ = false; // a release build
  updates.checkForUpdateAsync.mockResolvedValue({ isAvailable: false } as any);
  updates.fetchUpdateAsync.mockResolvedValue({ isNew: true } as any);
});
afterEach(() => {
  g.__DEV__ = savedDev;
  jest.restoreAllMocks();
});

it('downloads an available update for the next cold start and never reloads the running app', async () => {
  updates.checkForUpdateAsync.mockResolvedValue({ isAvailable: true } as any);
  expect(await fetchPendingUpdate()).toBe('downloaded');
  expect(updates.fetchUpdateAsync).toHaveBeenCalledTimes(1);
  expect(updates.reloadAsync).not.toHaveBeenCalled();
});

it('downloads nothing when there is no update', async () => {
  expect(await fetchPendingUpdate()).toBe('none');
  expect(updates.fetchUpdateAsync).not.toHaveBeenCalled();
});

it('does nothing in development', async () => {
  g.__DEV__ = true;
  expect(await fetchPendingUpdate()).toBe('skipped');
  expect(updates.checkForUpdateAsync).not.toHaveBeenCalled();
});

it('does nothing where updates are off (Expo Go, no update URL)', async () => {
  jest.replaceProperty(Updates, 'isEnabled', false);
  expect(await fetchPendingUpdate()).toBe('skipped');
  expect(updates.checkForUpdateAsync).not.toHaveBeenCalled();
});
