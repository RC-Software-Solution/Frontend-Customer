import appConfig, { EAS_PROJECT_ID_PLACEHOLDER } from '../app.config';
import appJson from '../app.json';
import easJson from '../eas.json';

const saved = { ...process.env };
beforeEach(() => {
  delete process.env.EAS_BUILD_PROFILE;
  delete process.env.EAS_PROJECT_ID;
});
afterEach(() => {
  process.env = { ...saved };
});

const evaluate = (expo: Record<string, any> = appJson.expo) => appConfig({ config: expo } as any);
const withProjectId = { ...appJson.expo, extra: { eas: { projectId: 'abc-123' } } };
const asEasBuild = (profile = 'production') => {
  process.env.EAS_BUILD_PROFILE = profile;
  process.env.EXPO_PUBLIC_API_URL = 'https://api.rcdelivery.com/api';
};

describe('app.config.ts', () => {
  it('works locally without a project id, pointing updates at the placeholder', () => {
    const c = evaluate();
    expect(c.updates?.url).toBe(`https://u.expo.dev/${EAS_PROJECT_ID_PLACEHOLDER}`);
    expect(c.extra?.eas).toBeUndefined(); // the placeholder is never written where EAS reads it
  });

  it('refuses an EAS build without the project id', () => {
    asEasBuild();
    expect(() => evaluate()).toThrow(/project id/);
  });

  it('builds updates.url from the project id eas init wrote', () => {
    asEasBuild();
    const c = evaluate(withProjectId);
    expect(c.updates?.url).toBe('https://u.expo.dev/abc-123');
    expect(c.extra?.eas?.projectId).toBe('abc-123');
  });

  it('also takes the project id from EAS_PROJECT_ID', () => {
    process.env.EAS_PROJECT_ID = 'from-env';
    expect(evaluate().updates?.url).toBe('https://u.expo.dev/from-env');
  });

  it('still refuses an EAS build without an https API URL', () => {
    process.env.EAS_BUILD_PROFILE = 'preview';
    process.env.EXPO_PUBLIC_API_URL = 'http://192.168.1.5:4001/api';
    expect(() => evaluate(withProjectId)).toThrow(/https/);
  });

  it('pins the runtime to the app version and never blocks launch on a download', () => {
    const c = evaluate(withProjectId);
    expect(c.runtimeVersion).toEqual({ policy: 'appVersion' });
    expect(c.updates).toMatchObject({ checkAutomatically: 'ON_LOAD', fallbackToCacheTimeout: 0 });
  });
});

it('gives each build profile the update channel of the same name', () => {
  expect(easJson.build.preview.channel).toBe('preview');
  expect(easJson.build.production.channel).toBe('production');
});
