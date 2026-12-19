// Tiny semver compare for the minimum-version check (M7): MAJOR.MINOR.PATCH numbers only.
// "1.2" counts as 1.2.0, a leading "v" is allowed, and a pre-release or build suffix ("-beta.1", "+42") is ignored.

/** [major, minor, patch], or null for anything that is not a version. */
export function parseVersion(v: unknown): [number, number, number] | null {
  if (typeof v !== 'string') return null;
  const m = /^\s*v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:[-+].*)?\s*$/.exec(v);
  if (!m) return null;
  return [Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0)];
}

/** -1 when a < b, 0 when equal, 1 when a > b; null if either is not a version. */
export function compareVersions(a: unknown, b: unknown): -1 | 0 | 1 | null {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa || !pb) return null;
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
  }
  return 0;
}

/** True only when both are versions and `installed` is older than `required`. */
export const isOlder = (installed: unknown, required: unknown) => compareVersions(installed, required) === -1;
