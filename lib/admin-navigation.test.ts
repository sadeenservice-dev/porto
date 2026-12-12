import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_QUICK_LINKS,
  buildAdminUrl,
  deserializeAdminDestination,
  parseAdminDestination,
  serializeAdminDestination,
} from './admin-navigation';

test('parseAdminDestination validates allowed tabs and sub-tabs and rejects invalid values', () => {
  assert.deepEqual(parseAdminDestination('?tab=projects'), { tab: 'projects' });
  assert.deepEqual(parseAdminDestination('?tab=content&sub=approach'), {
    tab: 'content',
    sub: 'approach',
  });
  assert.deepEqual(parseAdminDestination('?tab=skills&sub=services'), {
    tab: 'skills',
    sub: 'services',
  });
  assert.deepEqual(parseAdminDestination('?tab=projects&sub=invalid'), {
    tab: 'projects',
  });
  assert.equal(parseAdminDestination('?tab=unknown'), null);
  assert.equal(parseAdminDestination(''), null);
});

test('serialize/deserialize round-trips valid admin destinations safely', () => {
  const dest = { tab: 'content' as const, sub: 'about' as const };
  const raw = serializeAdminDestination(dest);
  assert.deepEqual(deserializeAdminDestination(raw), dest);
  assert.equal(deserializeAdminDestination('{bad json'), null);
  assert.equal(deserializeAdminDestination('{"tab":"hack"}'), null);
});

test('ADMIN_QUICK_LINKS covers all 10 existing admin areas with valid URLs', () => {
  assert.equal(ADMIN_QUICK_LINKS.length, 10);
  for (const link of ADMIN_QUICK_LINKS) {
    assert.equal(link.href, buildAdminUrl(link.tab, link.sub));
  }
});
