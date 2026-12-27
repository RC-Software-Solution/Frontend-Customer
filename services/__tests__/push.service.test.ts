import { Platform } from 'react-native';
import { getFcmToken } from '@/services/push/push.service';

let mockExpoGo = false;
jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: () => mockExpoGo }));
jest.mock('expo-device', () => ({ isDevice: true }));
const mockNotifications = {
  AndroidImportance: { MAX: 5 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getDevicePushTokenAsync: jest.fn(),
};
jest.mock('expo-notifications', () => mockNotifications);

const os = Platform.OS;
beforeEach(() => {
  jest.clearAllMocks();
  mockExpoGo = false;
  Platform.OS = 'android';
  mockNotifications.setNotificationChannelAsync.mockResolvedValue(null);
  mockNotifications.getPermissionsAsync.mockResolvedValue({ status: 'granted' });
  mockNotifications.getDevicePushTokenAsync.mockResolvedValue({ data: 'fcm-token' });
  jest.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => {
  Platform.OS = os;
  jest.restoreAllMocks();
});

it('returns the device token', async () => {
  expect(await getFcmToken()).toBe('fcm-token');
});

it('does not touch notifications in Expo Go', async () => {
  mockExpoGo = true;
  expect(await getFcmToken()).toBeNull();
  expect(mockNotifications.setNotificationChannelAsync).not.toHaveBeenCalled();
});

// Sign-in and sign-up wait for this: a push problem must mean "no token", never "can't sign in".
it.each(['setNotificationChannelAsync', 'getPermissionsAsync', 'getDevicePushTokenAsync'] as const)(
  'gives no token instead of throwing when %s fails',
  async (step) => {
    mockNotifications[step].mockRejectedValue(new Error('native failure'));
    await expect(getFcmToken()).resolves.toBeNull();
  },
);
