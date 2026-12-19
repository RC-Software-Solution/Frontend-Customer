/// <reference types="node" />
// metro.config.js bundles only the string constants of @sentry/conventions/attributes (scripts/sentry-slim-conventions.js)
import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '..');
const { MODULE, writeSlimConventions, withSlimSentryConventions } = require('../scripts/sentry-slim-conventions');
const full = require(require.resolve(MODULE, { paths: [root] }));

it('keeps every attribute name the SDK can import, and drops the documentation tables', () => {
  const slim = require(writeSlimConventions(root));
  const names = Object.keys(full).filter((k) => typeof full[k] === 'string');
  expect(names.length).toBeGreaterThan(100);
  for (const k of names) expect(slim[k]).toBe(full[k]);
  expect(slim.ATTRIBUTE_METADATA).toBeUndefined();
  expect(JSON.stringify(slim)).not.toMatch(/192\.168\./); // what scripts/check-bundle.mjs rejects
});

it('no Sentry package reads the dropped tables (an SDK upgrade that does must fail here)', () => {
  const sentryDir = path.join(root, 'node_modules', '@sentry');
  const users: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name !== 'conventions' && e.name !== 'node_modules') walk(p);
      } else if (/\.(c|m)?js$/.test(e.name) && /ATTRIBUTE_(METADATA|TYPE)\b/.test(fs.readFileSync(p, 'utf8'))) {
        users.push(path.relative(sentryDir, p));
      }
    }
  };
  walk(sentryDir);
  expect(users).toEqual([]);
});

it('Metro resolves the module to the slim copy and everything else as before', () => {
  const next = jest.fn(() => ({ type: 'sourceFile', filePath: '/x.js' }));
  const config = withSlimSentryConventions({ resolver: { resolveRequest: next } }, root);
  const ctx = { resolveRequest: jest.fn() };
  expect(config.resolver.resolveRequest(ctx, MODULE, 'android')).toEqual({ type: 'sourceFile', filePath: writeSlimConventions(root) });
  expect(next).not.toHaveBeenCalled();
  config.resolver.resolveRequest(ctx, 'react', 'android');
  expect(next).toHaveBeenCalledWith(ctx, 'react', 'android');
});
