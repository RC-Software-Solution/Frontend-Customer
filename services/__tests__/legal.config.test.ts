import { legalBaseUrl, legalUrl } from '../config/legal.config';

describe('legalBaseUrl', () => {
  it('uses the API URL origin by default', () => {
    expect(legalBaseUrl(undefined, 'https://api.example.com/api')).toBe('https://api.example.com');
  });

  it('prefers EXPO_PUBLIC_WEB_URL, without its path', () => {
    expect(legalBaseUrl('https://www.example.com/', 'https://api.example.com/api')).toBe('https://www.example.com');
  });

  it('ignores an empty or invalid web URL', () => {
    expect(legalBaseUrl('', 'https://api.example.com/api')).toBe('https://api.example.com');
    expect(legalBaseUrl('www.example.com', 'https://api.example.com:8443/api')).toBe('https://api.example.com:8443');
  });

  it('is null with neither', () => {
    expect(legalBaseUrl(undefined, undefined)).toBeNull();
    expect(legalBaseUrl('', '')).toBeNull();
  });
});

describe('legalUrl', () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  it('builds each page URL from the environment', () => {
    delete process.env.EXPO_PUBLIC_WEB_URL;
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com/api';
    expect(legalUrl('privacy')).toBe('https://api.example.com/privacy');
    expect(legalUrl('terms')).toBe('https://api.example.com/terms');
    expect(legalUrl('delete-account')).toBe('https://api.example.com/delete-account');
  });

  it('is null in a dev build on local services', () => {
    delete process.env.EXPO_PUBLIC_WEB_URL;
    delete process.env.EXPO_PUBLIC_API_URL;
    expect(legalUrl('privacy')).toBeNull();
  });
});
