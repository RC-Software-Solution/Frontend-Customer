import appConfig, { UPDATES_URL_PLACEHOLDER } from '../app.config';
import appJson from '../app.json';
import easJson from '../eas.json';

const saved = { ...process.env };
afterEach(() => {
  process.env = { ...saved };
});

const evaluate = (expo: Record<string, any> = appJson.expo) => appConfig({ config: expo } as any);

describe('app.config.ts', () => {
  it('passes the config through locally (no EAS profile)', () => {
    delete process.env.EAS_BUILD_PROFILE;
    expect(evaluate()).toBe(appJson.expo);
  });

  it('refuses an EAS build while updates.url is still the placeholder', () => {
    process.env.EAS_BUILD_PROFILE = 'production';
    process.env.EXPO_PUBLIC_API_URL = 'https://api.rcdelivery.com/api';
    expect(() => evaluate({ ...appJson.expo, updates: { url: UPDATES_URL_PLACEHOLDER } })).toThrow(/updates\.url/);
  });

  it('allows an EAS build once updates.url is real', () => {
    process.env.EAS_BUILD_PROFILE = 'production';
    process.env.EXPO_PUBLIC_API_URL = 'https://api.rcdelivery.com/api';
    const real = { ...appJson.expo, updates: { url: 'https://u.expo.dev/0000-real' } };
    expect(evaluate(real)).toBe(real);
  });

  it('still refuses an EAS build without an https API URL', () => {
    process.env.EAS_BUILD_PROFILE = 'preview';
    process.env.EXPO_PUBLIC_API_URL = 'http://192.168.1.5:4001/api';
    expect(() => evaluate({ ...appJson.expo, updates: { url: 'https://u.expo.dev/0000-real' } })).toThrow(/https/);
  });
});

describe('update settings', () => {
  it('pins the runtime to the app version and never blocks launch on a download', () => {
    expect(appJson.expo.runtimeVersion).toEqual({ policy: 'appVersion' });
    expect(appJson.expo.updates).toMatchObject({ checkAutomatically: 'ON_LOAD', fallbackToCacheTimeout: 0 });
  });

  it('gives each build profile the update channel of the same name', () => {
    expect(easJson.build.preview.channel).toBe('preview');
    expect(easJson.build.production.channel).toBe('production');
  });
});
