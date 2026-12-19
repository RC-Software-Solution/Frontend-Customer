import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import {
  checkAppVersion,
  evaluateVersion,
  fetchVersionPolicy,
  installedVersion,
  VERSION_CHECK_TIMEOUT_MS,
} from '../version/app-version';
import { API_CONFIG } from '../config/api.config';

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.2.0' }));
// A plain object, so tests can swap its fields with jest.replaceProperty
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { executionEnvironment: 'standalone', expoConfig: { version: '1.0.0' } },
  ExecutionEnvironment: { Bare: 'bare', Standalone: 'standalone', StoreClient: 'storeClient' },
}));

const URL = `${API_CONFIG.BASE_URLS.USER_SERVICE}/users/app-version`;
const policy = (over: Record<string, any> = {}) => ({
  app: 'customer',
  platform: 'ios',
  min_version: '0.0.0',
  latest_version: '1.2.0',
  update_url: 'https://apps.apple.com/app/id123',
  ...over,
});

let http: MockAdapter;
beforeEach(() => {
  http = new MockAdapter(axios);
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  http.restore();
  jest.restoreAllMocks();
});

describe('evaluateVersion', () => {
  it.each([
    ['min 0.0.0 and up to date', '1.2.0', policy(), { kind: 'ok' }],
    ['min 0.0.0 never blocks, even far behind', '0.1.0', policy({ latest_version: '0.1.0' }), { kind: 'ok' }],
    ['below min', '1.0.0', policy({ min_version: '1.1.0' }), { kind: 'required', minVersion: '1.1.0', updateUrl: 'https://apps.apple.com/app/id123' }],
    ['at min, below latest', '1.1.0', policy({ min_version: '1.1.0' }), { kind: 'recommended', latestVersion: '1.2.0', updateUrl: 'https://apps.apple.com/app/id123' }],
    ['newer than latest (a build in review)', '1.3.0', policy(), { kind: 'ok' }],
    ['no policy', '1.0.0', null, { kind: 'ok' }],
    ['unknown installed version', null, policy({ min_version: '9.0.0' }), { kind: 'ok' }],
    ['malformed min', '1.2.0', policy({ min_version: 'soon' }), { kind: 'ok' }],
    ['malformed min still lets latest recommend', '1.0.0', policy({ min_version: 'soon' }), { kind: 'recommended', latestVersion: '1.2.0', updateUrl: 'https://apps.apple.com/app/id123' }],
    ['min missing', '1.0.0', policy({ min_version: undefined, latest_version: undefined }), { kind: 'ok' }],
  ])('%s', (_name, installed, p, expected) => {
    expect(evaluateVersion(installed as any, p as any)).toEqual(expected);
  });

  it.each([
    ['https', 'https://play.google.com/store/apps/details?id=x', 'https://play.google.com/store/apps/details?id=x'],
    ['itms-apps', 'itms-apps://apps.apple.com/app/id1', 'itms-apps://apps.apple.com/app/id1'],
    ['market', 'market://details?id=x', 'market://details?id=x'],
    ['plain http', 'http://example.com', undefined],
    ['javascript', 'javascript:alert(1)', undefined],
    ['missing', null, undefined],
  ])('only opens a store or https link: %s', (_name, url, expected) => {
    const v = evaluateVersion('1.0.0', policy({ min_version: '2.0.0', update_url: url }));
    expect(v).toMatchObject({ kind: 'required' });
    expect((v as any).updateUrl).toBe(expected);
  });
});

describe('fetchVersionPolicy', () => {
  it('asks for the customer app on this platform, without auth, with a short timeout', async () => {
    http.onGet(URL).reply(200, policy());
    expect(await fetchVersionPolicy('android')).toEqual(policy());
    const req = http.history.get[0];
    expect(req.params).toEqual({ app: 'customer', platform: 'android' });
    expect(req.timeout).toBe(VERSION_CHECK_TIMEOUT_MS);
    expect(req.headers?.Authorization).toBeUndefined();
  });

  it.each([
    ['404 (endpoint not deployed yet)', (m: MockAdapter) => m.onGet(URL).reply(404, { message: 'Not found' })],
    ['500', (m: MockAdapter) => m.onGet(URL).reply(500)],
    ['network error', (m: MockAdapter) => m.onGet(URL).networkError()],
    ['timeout', (m: MockAdapter) => m.onGet(URL).timeout()],
    ['not JSON', (m: MockAdapter) => m.onGet(URL).reply(200, '<html>gateway</html>')],
  ])('fails open on %s', async (_name, arrange) => {
    arrange(http);
    expect(await fetchVersionPolicy('ios')).toBeNull();
  });
});

describe('installedVersion', () => {
  it('reads the native app version in a store build', () => {
    const spy = jest.replaceProperty(Constants, 'executionEnvironment', 'standalone' as any);
    expect(installedVersion()).toBe('1.2.0');
    spy.restore();
  });

  it("uses app.json's version in Expo Go, where the native version is Expo Go's", () => {
    jest.replaceProperty(Constants, 'executionEnvironment', 'storeClient' as any);
    expect(installedVersion()).toBe('1.0.0');
  });

  it('falls back to the config version when there is no native one', () => {
    jest.replaceProperty(Constants, 'executionEnvironment', 'bare' as any);
    jest.replaceProperty(Application, 'nativeApplicationVersion', null);
    expect(installedVersion()).toBe('1.0.0');
  });
});

describe('checkAppVersion', () => {
  beforeEach(() => jest.replaceProperty(Constants, 'executionEnvironment', 'standalone' as any));

  it('blocks below the minimum', async () => {
    http.onGet(URL).reply(200, policy({ min_version: '1.5.0', latest_version: '1.5.0' }));
    expect(await checkAppVersion()).toMatchObject({ kind: 'required', minVersion: '1.5.0' });
    expect(http.history.get[0].params.platform).toBe(Platform.OS);
  });

  it('is ok when the request fails', async () => {
    http.onGet(URL).networkError();
    expect(await checkAppVersion()).toEqual({ kind: 'ok' });
  });

  it('asks nothing on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web' as any);
    expect(await checkAppVersion()).toEqual({ kind: 'ok' });
    expect(http.history.get).toHaveLength(0);
  });
});
