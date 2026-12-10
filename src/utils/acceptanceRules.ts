import type {
  AntennaEntry,
  CheckDefinition,
  CheckResult,
  LimitRange,
  SiteFields,
  SiteSnapshot,
} from '../types/acceptance';

export const LIMITS = {
  rod: { max: 8 } satisfies LimitRange,
  coll: { max: 8 } satisfies LimitRange,
  v: { min: 198, max: 242 } satisfies LimitRange,
  vv: { min: 342, max: 418 } satisfies LimitRange,
  n: { max: 2 } satisfies LimitRange,
};

export const CHECK_ITEMS: CheckDefinition[] = [
  { id: 'rod', title: 'Lightning rod earth', unit: 'Ω', limit: LIMITS.rod },
  { id: 'coll', title: 'Collection earth system', unit: 'Ω', limit: LIMITS.coll },
  { id: 'buz', title: 'Buzzer test' },
  { id: 'gal', title: 'Galvanizing' },
  { id: 'pow', title: 'Power readings', unit: 'V', limit: LIMITS.v, isThreePhase: true },
  { id: 'ret', title: 'الراجع (neutral to earth)', unit: 'V', limit: LIMITS.n },
  { id: 'cln', title: 'Site cleanliness' },
];

export const PHASE_LABELS = ['L1-E', 'L2-E', 'L3-E', 'L1-L2', 'L2-L3', 'L3-L1'] as const;

export const FOLDER_MAP: Record<string, string> = {
  site: 'Site',
  tower: 'Tower',
  ptype: 'Power type',
  cast: 'Concrete casting',
  visits: 'Handover visits',
  lay: 'Layout',
  short: 'Shortcomings',
  rod: 'Earth - lightning rod',
  coll: 'Earth - collection system',
  buz: 'Buzzer test',
  gal: 'Galvanizing',
  pow: 'Power readings',
  ret: 'Neutral reading',
  cln: 'Cleanliness',
};

export function formatLimit(limit: LimitRange): string {
  if (limit.min != null && limit.max != null) {
    return `${limit.min} to ${limit.max}`;
  }
  if (limit.max != null) {
    return `up to ${limit.max}`;
  }
  if (limit.min != null) {
    return `at least ${limit.min}`;
  }
  return '';
}

export function isWithinLimit(value: number, limit: LimitRange): boolean {
  if (!Number.isFinite(value)) return false;
  return (limit.min == null || value >= limit.min) && (limit.max == null || value <= limit.max);
}

export function parseNumeric(raw: unknown): number | null {
  if (raw === '' || raw === null || raw === undefined) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function evaluateCheckStatus(check: CheckDefinition, fields: SiteFields): CheckResult {
  if (check.isThreePhase) {
    const readings = [1, 2, 3, 4, 5, 6].map((idx) => ({
      idx,
      val: parseNumeric(fields[`pow${idx}`]),
    }));
    if (readings.some((r) => r.val === null)) return '';
    return readings.every((r) =>
      isWithinLimit(r.val as number, r.idx > 3 ? LIMITS.vv : (check.limit ?? LIMITS.v)),
    )
      ? 'pass'
      : 'fail';
  }
  if (check.unit && check.limit) {
    const val = parseNumeric(fields[check.id]);
    if (val === null) return '';
    return isWithinLimit(val, check.limit) ? 'pass' : 'fail';
  }
  const raw = fields[check.id];
  if (raw === 'pass' || raw === 'fail' || raw === 'na') return raw;
  return '';
}

export interface CheckSummary {
  passed: number;
  failed: number;
  pending: number;
  done: number;
  total: number;
  tone: 'pass' | 'fail' | 'pend';
  label: string;
}

export function summarizeChecks(fields: SiteFields): CheckSummary {
  let passed = 0;
  let failed = 0;
  let pending = 0;

  for (const c of CHECK_ITEMS) {
    const status = evaluateCheckStatus(c, fields);
    if (status === 'fail') failed += 1;
    else if (status === 'pass' || status === 'na') passed += 1;
    else pending += 1;
  }

  const total = CHECK_ITEMS.length;
  const done = passed + failed;
  const tone: 'pass' | 'fail' | 'pend' = failed > 0 ? 'fail' : pending > 0 ? 'pend' : 'pass';
  const label =
    failed > 0
      ? `${failed} failed, ${pending} pending`
      : pending > 0
        ? `${done} of ${total} checks done`
        : 'All checks complete, no failures';

  return { passed, failed, pending, done, total, tone, label };
}

export function formatReadingText(check: CheckDefinition, fields: SiteFields): string {
  if (check.isThreePhase) {
    const parts = [1, 2, 3, 4, 5, 6].map(
      (idx) => `${PHASE_LABELS[idx - 1]} ${fields[`pow${idx}`] || '-'}`,
    );
    return `${parts.join(' / ')} V (3-phase)`;
  }
  if (check.unit) {
    return String(fields[check.id] || '');
  }
  return '';
}

export function createEmptyFields(dateStr?: string): SiteFields {
  const today = dateStr ?? new Date().toLocaleDateString('en-CA');
  return {
    site: '',
    pk: '',
    type: '',
    shared: false,
    date: today,
    ev: '',
    con: '',
    ph: '',
    lat: '',
    lng: '',
    tt: '',
    th: '',
    tm: '',
    lay: '',
    pt: '',
    po: '',
    vc: false,
    vk: false,
    rod: '',
    coll: '',
    buz: '',
    gal: '',
    pow1: '',
    pow2: '',
    pow3: '',
    pow4: '',
    pow5: '',
    pow6: '',
    ret: '',
    cln: '',
  };
}

export function createId(prefix = 's'): string {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
}

export function createDefaultSnapshot(dateStr?: string): SiteSnapshot {
  return {
    f: createEmptyFields(dateStr),
    a: [
      {
        sc: '',
        t: '',
        h: '',
        z: '',
        m: '',
        b: createId('a'),
        s: '',
      },
    ],
    c: [{ l: '', d: '' }],
    sm: [],
    sc: [],
  };
}

export function normalizeLegacySnapshot(raw: unknown): SiteSnapshot {
  const base = createDefaultSnapshot();
  if (!raw || typeof raw !== 'object') return base;

  const obj = raw as Record<string, unknown>;
  const rawFields = (obj.f && typeof obj.f === 'object' ? obj.f : {}) as Record<string, unknown>;
  const fields: SiteFields = { ...createEmptyFields('') };

  for (const [key, val] of Object.entries(rawFields)) {
    if (key === 'shared' || key === 'vc' || key === 'vk') {
      fields[key] = Boolean(val);
    } else if (typeof val === 'string' || typeof val === 'number') {
      fields[key] = String(val);
    } else if (typeof val === 'boolean') {
      fields[key] = val;
    }
  }

  if (rawFields.type === 'Shared') {
    fields.shared = true;
    fields.type = typeof rawFields.sub === 'string' ? rawFields.sub : '';
  }

  const antennas: AntennaEntry[] = Array.isArray(obj.a)
    ? obj.a.map((item) => {
        const a = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const sVal = a.s === 'yes' || a.s === 'no' ? a.s : '';
        return {
          sc: String(a.sc ?? ''),
          t: String(a.t ?? ''),
          h: String(a.h ?? ''),
          z: String(a.z ?? ''),
          m: String(a.m ?? ''),
          b: typeof a.b === 'string' && a.b ? a.b : createId('a'),
          s: sVal,
        };
      })
    : [];

  const castings = Array.isArray(obj.c)
    ? obj.c.map((item) => {
        const c = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          l: String(c.l ?? ''),
          d: String(c.d ?? ''),
        };
      })
    : [];

  const sm = Array.isArray(obj.sm)
    ? obj.sm.map(String).filter(Boolean)
    : typeof rawFields.sm === 'string'
      ? rawFields.sm.split('\n').map((s) => s.trim()).filter(Boolean)
      : [];

  const sc = Array.isArray(obj.sc)
    ? obj.sc.map(String).filter(Boolean)
    : typeof rawFields.sc === 'string'
      ? rawFields.sc.split('\n').map((s) => s.trim()).filter(Boolean)
      : [];

  return { f: fields, a: antennas, c: castings, sm, sc };
}

export function sanitizePathSegment(value: string): string {
  return String(value || '')
    .trim()
    .replace(/[^\w\u0600-\u06FF.-]+/g, '_');
}

export function sanitizeFilename(name: string): string {
  return (name || 'file').replace(/[^\w.-]+/g, '_');
}

export function buildMediaPath(
  packageName: string,
  siteNumber: string,
  bucketId: string,
  index: number,
  fileName: string,
  antennas: AntennaEntry[],
): string {
  const pkg = sanitizePathSegment(packageName) || 'No-package';
  const site = sanitizePathSegment(siteNumber) || 'No-site';
  const antIndex = antennas.findIndex((a) => a.b === bucketId);
  const folder =
    FOLDER_MAP[bucketId] || (antIndex >= 0 ? `Antenna ${antIndex + 1}` : bucketId);
  return `${pkg}/${site}/${folder}/${index + 1}-${sanitizeFilename(fileName)}`;
}

export function numericOrString(val: string): string | number {
  if (val === '') return '';
  const n = Number(val);
  return Number.isNaN(n) ? val : n;
}

export function buildSf6SheetData(snapshot: SiteSnapshot): {
  rows: Array<Array<string | number | null>>;
  merges: string[];
} {
  const antennas = snapshot.a;
  const fields = snapshot.f;
  const rows: Array<Array<string | number | null>> = [
    ['Sector', 'Antenna', 'height', 'Mechanical tilt', 'azimuth'],
  ];
  const merges: string[] = [];
  let headIdx = 0;

  antennas.forEach((a, k) => {
    const same = k > 0 && (!a.t || a.t === antennas[headIdx].t);
    if (!same) headIdx = k;
    rows.push([
      numericOrString(a.sc || String(k + 1)),
      same ? null : a.t,
      numericOrString(a.h),
      numericOrString(a.m),
      numericOrString(a.z),
    ]);
    if (same && (k + 1 === antennas.length || (antennas[k + 1].t && antennas[k + 1].t !== antennas[headIdx].t))) {
      merges.push(`B${headIdx + 2}:B${k + 2}`);
    }
  });

  rows.push([], ['N', numericOrString(fields.lat)], ['E', numericOrString(fields.lng)]);
  return { rows, merges };
}
