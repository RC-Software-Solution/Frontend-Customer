import appConfig, { EAS_PROJECT_ID_PLACEHOLDER } from '../app.config';
import appJson from '../app.json';
import easJson from '../eas.json';

const saved = { ...process.env };
beforeEach(() => {
  delete process.env.EAS_BUILD_PROFILE;
  delete process.env.EAS_PROJECT_ID;
  delete process.env.SENTRY_AUTH_TOKEN;
  delete process.env.SENTRY_ORG;
  delete process.env.SENTRY_PROJECT;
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

describe('Sentry config plugin (O1)', () => {
  const sentry = (c: ReturnType<typeof evaluate>) =>
    (c.plugins ?? []).find((p) => Array.isArray(p) && p[0] === '@sentry/react-native/expo') as [string, Record<string, unknown>];

  it('is added with source-map upload off when there is no SENTRY_AUTH_TOKEN, so builds still work', () => {
    const [, props] = sentry(evaluate());
    expect(props).toMatchObject({ project: 'rc-customer', disableAutoUpload: true });
    expect(props.organization).toBeUndefined();
    expect(JSON.stringify(props)).not.toMatch(/authToken/);
  });

  it('uploads when the token and org are set, and never puts the token in the config', () => {
    process.env.SENTRY_AUTH_TOKEN = 'sntrys_secret';
    process.env.SENTRY_ORG = 'rc-org';
    const c = evaluate();
    expect(sentry(c)[1]).toMatchObject({ organization: 'rc-org', project: 'rc-customer', disableAutoUpload: false });
    expect(JSON.stringify(c)).not.toContain('sntrys_secret');
  });

  it('refuses a token without an org (the upload would fail the build)', () => {
    process.env.SENTRY_AUTH_TOKEN = 'sntrys_secret';
    expect(() => evaluate()).toThrow(/SENTRY_ORG/);
  });

  it('keeps the plugins from app.json', () => {
    expect(evaluate().plugins).toEqual(expect.arrayContaining(appJson.expo.plugins));
  });
});

it('gives each build profile its Sentry environment', () => {
  expect(easJson.build.preview.env.EXPO_PUBLIC_SENTRY_ENVIRONMENT).toBe('staging');
  expect(easJson.build.production.env.EXPO_PUBLIC_SENTRY_ENVIRONMENT).toBe('production');
});

it('gives each build profile the update channel of the same name', () => {
  expect(easJson.build.preview.channel).toBe('preview');
  expect(easJson.build.production.channel).toBe('production');
});
