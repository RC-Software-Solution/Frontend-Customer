// Error reporting (go-live O1): off unless EXPO_PUBLIC_SENTRY_DSN is set, and no personal data when on.
import * as Sentry from '@sentry/react-native';
import { scrubBreadcrumb, scrubEvent } from '../monitoring/sentryScrub';


const init = Sentry.init as jest.Mock;
const capture = Sentry.captureException as jest.Mock;

// A fresh copy of the module each time: it remembers whether it was initialised
const load = (): typeof import('../monitoring/sentry') => {
  let mod: typeof import('../monitoring/sentry') | undefined;
  jest.isolateModules(() => {
    mod = require('../monitoring/sentry');
  });
  return mod!;
};

beforeEach(() => {
  init.mockClear();
  capture.mockClear();
});

describe('Sentry setup', () => {
  it('is off without a DSN: no init, and reportError does nothing', () => {
    const { initSentry, reportError } = load();
    expect(initSentry({})).toBe(false);
    expect(initSentry({ dsn: '   ' })).toBe(false);
    reportError(new Error('boom'));
    expect(init).not.toHaveBeenCalled();
    expect(capture).not.toHaveBeenCalled();
  });

  it('the bundle has no DSN unless EXPO_PUBLIC_SENTRY_DSN is set, so the default is off', () => {
    expect(load().initSentry()).toBe(process.env.EXPO_PUBLIC_SENTRY_DSN ? true : false);
  });

  it('with a DSN: initialises once, with the environment and nothing personal', () => {
    const { initSentry, reportError } = load();
    expect(initSentry({ dsn: 'https://k@o1.ingest.sentry.io/2', environment: 'staging' })).toBe(true);
    expect(initSentry({ dsn: 'https://k@o1.ingest.sentry.io/2' })).toBe(true);
    expect(init).toHaveBeenCalledTimes(1);
    const o = init.mock.calls[0][0];
    expect(o).toMatchObject({
      dsn: 'https://k@o1.ingest.sentry.io/2',
      environment: 'staging',
      sendDefaultPii: false,
      attachScreenshot: false,
      attachViewHierarchy: false,
      enableUserInteractionTracing: false,
      replaysSessionSampleRate: 0,
      replaysOnErrorSampleRate: 0,
    });
    expect(o.tracesSampleRate).toBeUndefined();
    // the scrubber runs on every event and breadcrumb (isolateModules loads its own copy, so compare behaviour)
    expect(o.beforeSend({ message: 'for a@b.lk', user: { id: 1, email: 'a@b.lk' } })).toEqual({ message: 'for [email]', user: { id: 1 } });
    expect(o.beforeBreadcrumb({ message: 'call 0771234567' })).toEqual({ message: 'call [phone]' });

    const err = new Error('boom');
    reportError(err);
    expect(capture).toHaveBeenCalledWith(err);
  });
});

describe('scrubber', () => {
  it('removes emails, phones, tokens and sensitive query values from text', () => {
    expect(scrubEvent({ message: 'no account for nimal@example.lk' }).message).toBe('no account for [email]');
    for (const phone of ['0771234567', '+94771234567', '+94 77 123 4567', '077-123-4567']) {
      expect(scrubEvent({ message: `call ${phone}` }).message).toBe('call [phone]');
    }
    const crumb = scrubBreadcrumb({
      category: 'xhr',
      data: { url: 'https://api.x/api/users/reset?token=abc&email=a%40b.lk&page=2', method: 'POST', status_code: 500 },
    });
    expect(crumb.data).toEqual({ url: 'https://api.x/api/users/reset?token=[Filtered]&email=[Filtered]&page=2', method: 'POST', status_code: 500 });
  });

  it('drops the customer from an event but keeps what debugging needs', () => {
    const event = {
      user: { id: 12, email: 'kamal@example.com', username: 'Kamal' },
      extra: { order: { id: 'ORD-1', customer_name: 'Kamal Perera', phone_number: '0771234567', delivery_address: '12 Galle Rd', total: 1200 } },
      breadcrumbs: [{ category: 'console', message: 'Order failed for kamal@example.com', data: { arguments: [{ name: 'Kamal', address: 'Galle' }] } }],
      exception: { values: [{ type: 'AxiosError', value: 'Request failed for 0771234567', stacktrace: { frames: [{ filename: 'app:///index.bundle', vars: { phone: 'x' } }] } }] },
      contexts: { device: { model: 'Pixel 8' } },
      tags: { 'os.name': 'Android' },
    };
    const out = scrubEvent(event) as any;
    const text = JSON.stringify(out);
    for (const leak of ['kamal@example.com', 'Kamal', '0771234567', 'Galle']) expect(text).not.toContain(leak);
    expect(out.user).toEqual({ id: 12 });
    expect(out.extra.order).toMatchObject({ id: 'ORD-1', total: 1200 });
    expect(out.exception.values[0].type).toBe('AxiosError');
    expect(out.exception.values[0].stacktrace.frames).toEqual([{ filename: 'app:///index.bundle' }]);
    expect(out.contexts).toEqual({ device: { model: 'Pixel 8' } });
    expect(out.tags).toEqual({ 'os.name': 'Android' });
    expect(event.user.email).toBe('kamal@example.com'); // the original is untouched
  });

  it('keeps ids, dates and timestamps', () => {
    for (const keep of ['order 1234', '2026-12-19 10:30:00', '1734612345678', '/api/orders/42?status=pending']) {
      expect(scrubEvent({ message: keep }).message).toBe(keep);
    }
    expect(scrubEvent(null)).toBeNull();
    expect(scrubEvent({ extra: { city: 'Galle', capacity: 40 } })).toEqual({ extra: { city: '[Filtered]', capacity: 40 } });
  });
});
