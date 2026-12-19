// Publishes an over-the-air update (EAS Update) the safe way. See docs/RELEASE.md.
//
//   npm run ota-update -- <preview|production> "<message>" [--dry-run] [extra eas update flags...]
//
// 1. Bundles with the same EXPO_PUBLIC_API_URL as that profile's store build (eas.json build.<profile>.env).
//    `eas update` does not read eas.json's build env, and a release bundle without an https API URL refuses to
//    start (services/config/api.config.ts), so bundling without it would ship a crash to every phone on the channel.
// 2. Scans the bundle with scripts/check-bundle.mjs (no dev hosts, no debug logs, the right API URL inlined).
// 3. Uploads exactly that bundle to the channel of the same name (eas update --skip-bundler).
// 4. With SENTRY_AUTH_TOKEN (and SENTRY_ORG) set, also uploads its source maps to Sentry, so crash reports from this
//    update show real file names and lines. Without the token this step is skipped (docs/RELEASE.md).
// --dry-run stops after step 2 and needs no Expo account.
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";

const OUT = "dist-update";
const [profile, message, ...rest] = process.argv.slice(2);
const dryRun = rest.includes("--dry-run");
const passThrough = rest.filter((a) => a !== "--dry-run");

const eas = JSON.parse(readFileSync(new URL("../eas.json", import.meta.url), "utf8"));
const build = eas.build?.[profile];
if (!build || !message) {
  console.error('usage: npm run ota-update -- <preview|production> "<message>" [--dry-run] [eas update flags]');
  console.error(`profiles in eas.json: ${Object.keys(eas.build ?? {}).join(", ")}`);
  process.exit(2);
}
const apiUrl = build.env?.EXPO_PUBLIC_API_URL;
const channel = build.channel;
if (!apiUrl?.startsWith("https://") || !channel) {
  console.error(`eas.json build.${profile} needs an https env.EXPO_PUBLIC_API_URL and a channel`);
  process.exit(2);
}

// Every EXPO_PUBLIC_* value of the profile (API URL, Sentry DSN and environment), exactly as in its store build
const env = { ...process.env, ...build.env, NODE_ENV: "production" };
const sentryUpload = Boolean(process.env.SENTRY_AUTH_TOKEN);
const run = (cmd, args) => {
  console.log(`\n$ ${cmd} ${args.join(" ")}`);
  const r = spawnSync(cmd, args, { stdio: "inherit", env, shell: process.platform === "win32" });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

rmSync(OUT, { recursive: true, force: true });
run("npx", [
  "expo", "export", "--output-dir", OUT, "--dump-assetmap", "--platform", "ios", "--platform", "android", "--clear",
  ...(sentryUpload ? ["--source-maps"] : []),
]);
run("node", ["scripts/check-bundle.mjs", OUT, apiUrl]);

if (dryRun) {
  console.log(`\nDry run: ${OUT}/ is built and clean for channel "${channel}". Nothing was uploaded.`);
  process.exit(0);
}
run("npx", [
  "eas-cli@latest", "update",
  "--channel", channel,
  "--environment", profile,
  "--message", message,
  "--skip-bundler", "--input-dir", OUT,
  ...passThrough,
]);
if (sentryUpload) run("npx", ["sentry-expo-upload-sourcemaps", OUT]);
else console.log("\nSENTRY_AUTH_TOKEN not set: source maps not uploaded to Sentry (crash stacks of this update stay minified).");
