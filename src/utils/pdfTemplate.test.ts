import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyFields } from './acceptanceRules';
import { buildPdfReportHtml } from './pdfTemplate';

test('buildPdfReportHtml renders structured Vodafone report with escaped fields and updated 8 ohm limits', () => {
  const fields = createEmptyFields('2026-12-09');
  fields.site = 'CAI-808 <Test>';
  fields.pk = 'P14';
  fields.type = 'Greenfield';
  fields.shared = true;
  fields.rod = '7.2';
  fields.coll = '9.4';
  fields.pow1 = '220';
  fields.pow2 = '221';
  fields.pow3 = '219';
  fields.pow4 = '382';
  fields.pow5 = '381';
  fields.pow6 = '380';
  fields.lay = 'Cabinet shifted 1.5m north';

  const html = buildPdfReportHtml(
    {
      f: fields,
      a: [{ sc: '1', t: 'Huawei 8P', h: '28', m: '2', z: '120', b: 'a1', s: 'yes' }],
      c: [{ l: 'Foundation', d: '2026-11-20' }],
      sm: ['Earth bar'],
      sc: ['Concrete cube 28d'],
    },
    {},
    new Map(),
  );

  assert.match(html, /CAI-808 &#60;Test&#62;/);
  assert.match(html, /up to 8 Ω/);
  assert.match(html, /1 failed, 4 pending/);
  assert.match(html, /L1-E 220 · L2-E 221 · L3-E 219 V/);
  assert.match(html, /L1-L2 382 · L2-L3 381 · L3-L1 380 V/);
  assert.match(html, /Huawei 8P/);
  assert.match(html, /Cabinet shifted 1\.5m north/);
  assert.match(html, /Earth bar/);
});
