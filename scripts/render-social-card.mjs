#!/usr/bin/env node
/*
 * Render docs/social-card.svg into docs/social-card.png, the 1200 × 630 link-preview image named by
 * the og:image and twitter:image tags in docs/index.html. Run it by hand after editing the SVG:
 *
 *   node scripts/render-social-card.mjs
 *
 * LinkedIn and most other link previews need a raster image, and ImageMagick here falls back to its
 * weak internal SVG renderer, so this uses a local headless Chromium: the same text, emoji and font
 * rendering as opening the SVG in a browser, with no npm dependency or visible window. It prefers
 * Playwright's chrome-headless-shell, then Google Chrome or Chromium. Set CHROME_PATH to choose a
 * binary. A throwaway browser profile keeps your own browser data untouched. Not part of
 * `npm run build`: CI machines may lack these fonts, and the committed PNG is the published file.
 * — Claude Opus 5.5
 */
import {spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {homedir, tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

/** Screenshot the SVG at exactly the card size, then confirm the PNG really has that size. — Claude Opus 5.5 */
function renderSocialCard() {
  const browserPath = findChromiumBrowser();
  const browserProfilePath = mkdtempSync(join(tmpdir(), 'social-card-profile-'));
  try {
    const result = spawnSync(browserPath, [
      '--headless',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--force-device-scale-factor=1',
      `--user-data-dir=${browserProfilePath}`,
      `--window-size=${socialCardSize.width},${socialCardSize.height}`,
      `--screenshot=${socialCardImagePath}`,
      pathToFileURL(socialCardSourcePath).href,
    ], {encoding: 'utf8', timeout: 60_000});
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`Chromium exited with ${result.status}:\n${result.stderr}`);
  } finally {
    rmSync(browserProfilePath, {recursive: true, force: true});
  }
  const renderedSize = readPngSize(socialCardImagePath);
  if (renderedSize.width !== socialCardSize.width || renderedSize.height !== socialCardSize.height) {
    throw new Error(`Expected ${socialCardSize.width} × ${socialCardSize.height}, got ${renderedSize.width} × ${renderedSize.height}.`);
  }
  console.log(`Rendered ${socialCardImagePath} (${renderedSize.width} × ${renderedSize.height}) with ${browserPath}`);
}

/** Return the first available headless-capable Chromium, preferring one that never opens a window. — Claude Opus 5.5 */
function findChromiumBrowser() {
  const candidatePaths = [
    process.env.CHROME_PATH,
    ...findPlaywrightHeadlessShells(),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const browserPath = candidatePaths.find(candidatePath => existsSync(candidatePath));
  if (!browserPath) throw new Error('No Chromium found. Install Chrome, or set CHROME_PATH to a Chromium binary.');
  return browserPath;
}

/** List Playwright's cached chrome-headless-shell binaries, newest revision first. — Claude Opus 5.5 */
function findPlaywrightHeadlessShells() {
  const cachePaths = [join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), '.cache/ms-playwright')];
  return cachePaths.filter(existsSync).flatMap(cachePath =>
    readdirSync(cachePath)
      .filter(name => name.startsWith('chromium_headless_shell-'))
      .sort((left, right) => Number(right.split('-')[1]) - Number(left.split('-')[1]))
      .flatMap(revision => readdirSync(join(cachePath, revision))
        .filter(name => name.startsWith('chrome-headless-shell-'))
        .map(platform => join(cachePath, revision, platform, 'chrome-headless-shell'))));
}

/** Read width and height from the PNG header, without an image library. — Claude Opus 5.5 */
function readPngSize(imagePath) {
  const header = readFileSync(imagePath).subarray(0, 24);
  if (!header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    throw new Error(`${imagePath} is not a PNG.`);
  }
  return {width: header.readUInt32BE(16), height: header.readUInt32BE(20)};
}

// Supporting constants sit after the functions; they are initialised before the call below. — Claude Opus 5.5
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const socialCardSourcePath = join(repositoryRoot, 'docs/social-card.svg');
const socialCardImagePath = join(repositoryRoot, 'docs/social-card.png');
const socialCardSize = {width: 1200, height: 630};

renderSocialCard();
