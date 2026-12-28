// Advertising storage stays denied for every visitor, wherever they are and whatever they choose.
// Runs the page's own consent script with a stand-in browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = name => readFileSync(new URL(`../src/components/${name}.astro`, import.meta.url), 'utf8');
const script = read('ConsentDefaults').match(/<script is:inline>([\s\S]*?)<\/script>/)[1];
const banner = read('ConsentBanner');
const AD_KEYS = ['ad_storage', 'ad_user_data', 'ad_personalization'];

function visit({ timeZone, saved = null }) {
  const classes = new Set(), window = {};
  runInNewContext(script, {
    window,
    gtag: (...args) => window.gtag(...args),
    document: { documentElement: { classList: { add: name => classes.add(name) } } },
    localStorage: { getItem: () => (saved ? JSON.stringify({ v: saved, t: Date.now() }) : null) },
    Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone }) }) },
  });
  const calls = Array.from(window.dataLayer, args => JSON.parse(JSON.stringify([...args])));
  return { classes: [...classes], defaults: calls.filter(c => c[1] === 'default').map(c => c[2]), updates: calls.filter(c => c[1] === 'update').map(c => c[2]) };
}

test('advertising storage is denied by default in every region', () => {
  const { defaults } = visit({ timeZone: 'America/Chicago' });
  assert.equal(defaults.length, 2, 'one default for Europe and one for everywhere else');
  for (const d of defaults) for (const key of AD_KEYS) assert.equal(d[key], 'denied', key);
  const [europe, elsewhere] = [defaults.find(d => d.region), defaults.find(d => !d.region)];
  assert.ok(europe.region.includes('DE') && europe.region.includes('GB') && europe.region.includes('CH'));
  assert.equal(europe.analytics_storage, 'denied');
  assert.equal(elsewhere.analytics_storage, 'granted');
});

test('a saved choice changes analytics only', () => {
  for (const saved of ['granted', 'denied']) {
    const { updates, classes } = visit({ timeZone: 'Europe/Paris', saved });
    assert.deepEqual(updates, [{ analytics_storage: saved }]);
    assert.deepEqual(classes, [`consent-${saved}`]);
  }
  assert.deepEqual(visit({ timeZone: 'Europe/Paris' }).classes, ['consent-pending']);
  assert.deepEqual(visit({ timeZone: 'America/Chicago' }).classes, []);
});

test('the banner never asks Google for advertising storage', () => {
  assert.match(banner, /gtag\('consent', 'update', \{ analytics_storage: value \}\)/);
  assert.doesNotMatch(banner, /ad_storage|ad_user_data|ad_personalization/);
});
