import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHECK_ITEMS,
  buildMediaPath,
  buildSf6SheetData,
  createEmptyFields,
  evaluateCheckStatus,
  normalizeLegacySnapshot,
  summarizeChecks,
} from './acceptanceRules';

test('earth resistance checks enforce 8 ohm upper bound on lightning rod and collection system', () => {
  const fields = createEmptyFields('2026-12-09');
  const rod = CHECK_ITEMS.find((c) => c.id === 'rod')!;
  const coll = CHECK_ITEMS.find((c) => c.id === 'coll')!;

  assert.equal(evaluateCheckStatus(rod, fields), '');

  fields.rod = '7.8';
  assert.equal(evaluateCheckStatus(rod, fields), 'pass');

  fields.rod = '8.1';
  assert.equal(evaluateCheckStatus(rod, fields), 'fail');

  fields.coll = '7.8';
  assert.equal(evaluateCheckStatus(coll, fields), 'pass');

  fields.coll = '8.1';
  assert.equal(evaluateCheckStatus(coll, fields), 'fail');
});

test('three-phase power readings require all 6 inputs and validate phase-to-earth & phase-to-phase limits', () => {
  const fields = createEmptyFields('2026-12-09');
  const pow = CHECK_ITEMS.find((c) => c.id === 'pow')!;

  fields.pow1 = '220';
  fields.pow2 = '221';
  fields.pow3 = '219';
  fields.pow4 = '380';
  fields.pow5 = '382';
  assert.equal(evaluateCheckStatus(pow, fields), '');

  fields.pow6 = '381';
  assert.equal(evaluateCheckStatus(pow, fields), 'pass');

  fields.pow4 = '430';
  assert.equal(evaluateCheckStatus(pow, fields), 'fail');
});

test('summarizeChecks counts failures, pending, and completion accurately', () => {
  const fields = createEmptyFields('2026-12-09');
  fields.rod = '3.2';
  fields.coll = '9.2';

  const summary = summarizeChecks(fields);
  assert.equal(summary.failed, 1);
  assert.equal(summary.passed, 1);
  assert.equal(summary.pending, 5);
  assert.equal(summary.tone, 'fail');
  assert.equal(summary.label, '1 failed, 5 pending');

  fields.coll = '2.4';
  fields.buz = 'pass';
  fields.gal = 'na';
  fields.pow1 = '220';
  fields.pow2 = '220';
  fields.pow3 = '220';
  fields.pow4 = '380';
  fields.pow5 = '380';
  fields.pow6 = '380';
  fields.ret = '1.1';
  fields.cln = 'pass';

  const complete = summarizeChecks(fields);
  assert.equal(complete.failed, 0);
  assert.equal(complete.pending, 0);
  assert.equal(complete.tone, 'pass');
  assert.equal(complete.label, 'All checks complete, no failures');
});

test('normalizeLegacySnapshot migrates legacy Shared site type and string shortcomings', () => {
  const normalized = normalizeLegacySnapshot({
    f: { site: 'CAI-100', type: 'Shared', sub: 'Rooftop', sm: 'Cable\nTray', sc: 'Soil test' },
    a: [{ sc: '1', t: 'Huawei 8P', h: '24', m: '2', z: '120', s: 'yes' }],
    c: [],
  });

  assert.equal(normalized.f.shared, true);
  assert.equal(normalized.f.type, 'Rooftop');
  assert.deepEqual(normalized.sm, ['Cable', 'Tray']);
  assert.deepEqual(normalized.sc, ['Soil test']);
  assert.equal(normalized.a[0].s, 'yes');
});

test('buildSf6SheetData merges identical consecutive antenna rows and appends coordinates', () => {
  const fields = createEmptyFields('2026-12-09');
  fields.lat = '30.0444';
  fields.lng = '31.2357';

  const { rows, merges } = buildSf6SheetData({
    f: fields,
    a: [
      { sc: '1', t: 'Kathrein 800', h: '30', m: '2', z: '0', b: 'a1', s: 'yes' },
      { sc: '2', t: '', h: '30', m: '2', z: '120', b: 'a2', s: 'yes' },
      { sc: '3', t: 'Kathrein 800', h: '30', m: '3', z: '240', b: 'a3', s: 'no' },
    ],
    c: [],
    sm: [],
    sc: [],
  });

  assert.deepEqual(merges, ['B2:B4']);
  assert.equal(rows[1][1], 'Kathrein 800');
  assert.equal(rows[2][1], null);
  assert.equal(rows[3][1], null);
  assert.deepEqual(rows[5], ['N', 30.0444]);
  assert.deepEqual(rows[6], ['E', 31.2357]);
});

test('buildMediaPath organizes media by package, site, and folder', () => {
  const path = buildMediaPath(
    'Pkg 12',
    'CAI-4021',
    'a2',
    0,
    'sector photo.jpg',
    [
      { sc: '1', t: '', h: '', z: '', m: '', b: 'a1', s: '' },
      { sc: '2', t: '', h: '', z: '', m: '', b: 'a2', s: '' },
    ],
  );
  assert.equal(path, 'Pkg_12/CAI-4021/Antenna 2/1-sector_photo.jpg');
});
