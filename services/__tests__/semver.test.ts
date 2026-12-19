import { compareVersions, isOlder, parseVersion } from '../utils/semver';

describe('parseVersion', () => {
  it.each([
    ['1.2.3', [1, 2, 3]],
    ['1.2', [1, 2, 0]],
    ['1', [1, 0, 0]],
    ['v2.0.1', [2, 0, 1]],
    [' 1.0.0 ', [1, 0, 0]],
    ['1.10.0', [1, 10, 0]],
    ['1.2.3-beta.1', [1, 2, 3]],
    ['1.2.3+45', [1, 2, 3]],
    ['0.0.0', [0, 0, 0]],
  ])('%p -> %p', (v, expected) => {
    expect(parseVersion(v)).toEqual(expected);
  });

  it.each([undefined, null, '', 'abc', '1..2', '1.2.3.4', '1.x', '.1', 42, {}])('refuses %p', (v) => {
    expect(parseVersion(v)).toBeNull();
  });
});

describe('compareVersions', () => {
  it.each([
    ['1.0.0', '1.0.0', 0],
    ['1.0', '1.0.0', 0],
    ['1.0.0', '1.0.1', -1],
    ['1.0.1', '1.0.0', 1],
    ['1.9.0', '1.10.0', -1], // numeric, not string, order
    ['2.0.0', '1.99.99', 1],
    ['1.2.3', '1.3.0', -1],
    ['1.2.3-beta', '1.2.3', 0], // suffixes are ignored
    ['0.0.0', '0.0.0', 0],
  ])('%s vs %s = %d', (a, b, expected) => {
    expect(compareVersions(a, b)).toBe(expected);
  });

  it('is null when either side is not a version', () => {
    expect(compareVersions('1.0.0', 'latest')).toBeNull();
    expect(compareVersions(undefined, '1.0.0')).toBeNull();
  });
});

describe('isOlder', () => {
  it('is true only for a real, older version', () => {
    expect(isOlder('1.0.0', '1.0.1')).toBe(true);
    expect(isOlder('1.0.1', '1.0.1')).toBe(false);
    expect(isOlder('1.0.2', '1.0.1')).toBe(false);
    expect(isOlder('1.0.0', '0.0.0')).toBe(false); // min 0.0.0 never blocks
    expect(isOlder('1.0.0', null)).toBe(false); // fail open
    expect(isOlder(null, '9.9.9')).toBe(false);
  });
});
