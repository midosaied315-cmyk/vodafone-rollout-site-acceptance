import type { MediaMap, SiteFields, SiteSnapshot } from '../types/acceptance';
import {
  CHECK_ITEMS,
  FOLDER_MAP,
  LIMITS,
  buildMediaPath,
  evaluateCheckStatus,
  formatLimit,
  formatReadingText,
  summarizeChecks,
} from './acceptanceRules';

type CheckItem = (typeof CHECK_ITEMS)[number];

export const escapeHtml = (value: unknown): string =>
  String(value ?? '').replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function formatNumberedList(items: string[]): string {
  if (!items.length) return '<span class="muted">None recorded</span>';
  return `<div class="num-list">${items
    .map(
      (item, idx) =>
        `<div class="num-row"><span class="num-idx">${idx + 1}.</span><span class="num-txt">${escapeHtml(item)}</span></div>`,
    )
    .join('')}</div>`;
}

function formatPdfReadingHtml(check: CheckItem, fields: SiteFields): string {
  if (!check.isThreePhase) {
    if (!check.unit) return '<span class="muted">—</span>';
    const raw = fields[check.id];
    return raw ? `${escapeHtml(raw)} ${escapeHtml(check.unit)}` : '<span class="muted">—</span>';
  }
  const vals = [
    fields.pow1,
    fields.pow2,
    fields.pow3,
    fields.pow4,
    fields.pow5,
    fields.pow6,
  ];
  if (!vals.some(Boolean)) return '<span class="muted">—</span>';
  if (vals.every(Boolean)) {
    return `<div class="reading-stack">
      <div>L1-E ${escapeHtml(fields.pow1)} · L2-E ${escapeHtml(fields.pow2)} · L3-E ${escapeHtml(fields.pow3)} V</div>
      <div>L1-L2 ${escapeHtml(fields.pow4)} · L2-L3 ${escapeHtml(fields.pow5)} · L3-L1 ${escapeHtml(fields.pow6)} V</div>
    </div>`;
  }
  return escapeHtml(formatReadingText(check, fields));
}

export function buildPdfReportHtml(
  snapshot: SiteSnapshot,
  media: MediaMap,
  thumbLookup: Map<File, string>,
): string {
  const f = snapshot.f;
  const summary = summarizeChecks(f);
  const totalMedia = Object.values(media).reduce((acc, files) => acc + files.length, 0);
  const totalShortcomings = snapshot.sm.length + snapshot.sc.length;

  const renderMediaThumbnails = (bucketId: string): string => {
    const files = media[bucketId] || [];
    if (!files.length) return '<span class="muted">—</span>';
    return `<div class="thumb-grid">${files
      .map((file, idx) => {
        const src =
          thumbLookup.get(file) ||
          buildMediaPath(f.pk, f.site, bucketId, idx, file.name, snapshot.a);
        if (/^image\//.test(file.type)) {
          return `<div class="thumb-item"><img src="${src}" alt="${escapeHtml(file.name)}" /></div>`;
        }
        return `<div class="file-chip">${escapeHtml(file.name)}</div>`;
      })
      .join('')}</div>`;
  };

  const siteSubtitleParts = [
    f.pk ? `Package ${f.pk}` : '',
    f.type ? `${f.shared ? 'Shared ' : ''}${f.type}` : f.shared ? 'Shared site' : '',
    f.date || '',
  ].filter(Boolean);

  const summaryStyle =
    summary.tone === 'fail'
      ? 'color:#C0201B;background:#FEF2F2;border-color:#FECACA;'
      : summary.tone === 'pass'
        ? 'color:#137A3A;background:#ECFDF5;border-color:#A7F3D0;'
        : 'color:#3F3F46;background:#F4F4F1;border-color:#E2E2DC;';

  const checkRowsHtml = CHECK_ITEMS.map((check) => {
    const limitText = check.limit
      ? `${formatLimit(check.limit)} ${check.unit}${
          check.isThreePhase ? ` (P-E) · ${formatLimit(LIMITS.vv)} V (P-P)` : ''
        }`
      : 'Visual / Manual';
    const status = evaluateCheckStatus(check, f) || 'pending';
    const statusLabel =
      status === 'pass'
        ? 'PASS'
        : status === 'fail'
          ? 'FAIL'
          : status === 'na'
            ? 'N/A'
            : 'PENDING';
    const statusClass =
      status === 'pass'
        ? 'st-pass'
        : status === 'fail'
          ? 'st-fail'
          : status === 'na'
            ? 'st-na'
            : 'st-pend';

    return `<tr>
      <td class="col-title">${escapeHtml(check.title)}</td>
      <td class="mono">${formatPdfReadingHtml(check, f)}</td>
      <td class="mono muted">${escapeHtml(limitText)}</td>
      <td><span class="st ${statusClass}">${statusLabel}</span></td>
      <td>${renderMediaThumbnails(check.id)}</td>
    </tr>`;
  }).join('');

  const antennaRowsHtml = snapshot.a.length
    ? snapshot.a
        .map(
          (a, i) => `<tr>
        <td class="mono">#${i + 1}</td>
        <td class="mono">${escapeHtml(a.sc || i + 1)}</td>
        <td>${escapeHtml(a.t || (i > 0 ? 'Same as above' : '—'))}</td>
        <td class="mono">${escapeHtml(a.h ? `${a.h} m` : '—')}</td>
        <td class="mono">${escapeHtml(a.m ? `${a.m}°` : '—')}</td>
        <td class="mono">${escapeHtml(a.z ? `${a.z}°` : '—')}</td>
        <td>${
          a.s === 'yes'
            ? '<span class="st st-pass">YES</span>'
            : a.s === 'no'
              ? '<span class="st st-fail">NO</span>'
              : '<span class="muted">—</span>'
        }</td>
        <td>${renderMediaThumbnails(a.b)}</td>
      </tr>`,
        )
        .join('')
    : `<tr><td colspan="8" class="muted">No antennas recorded.</td></tr>`;

  const castingRowsHtml = snapshot.c.length
    ? snapshot.c
        .filter((c) => c.l || c.d)
        .map(
          (c) =>
            `<tr><th>${escapeHtml(c.l || 'Element')}</th><td class="mono">${escapeHtml(
              c.d || '—',
            )}</td></tr>`,
        )
        .join('')
    : '';

  const mediaSections = (['site', 'tower', 'lay', 'short', 'ptype', 'cast', 'visits'] as const)
    .filter((id) => (media[id] || []).length > 0)
    .map(
      (id) => `<div class="media-block">
        <div class="media-label">${escapeHtml(FOLDER_MAP[id] || id)}</div>
        ${renderMediaThumbnails(id)}
      </div>`,
    )
    .join('');

  return `<style>
    #rp {
      box-sizing: border-box;
      width: 794px;
      padding: 24px 32px 28px;
      background: #FFFFFF;
      color: #17171A;
      font-family: Arial, Tahoma, "Segoe UI", Helvetica, sans-serif;
      font-size: 12px;
      line-height: 1.42;
      word-spacing: 0.04em;
    }
    #rp *, #rp *::before, #rp *::after {
      box-sizing: border-box;
    }
    #rp .top-rule {
      height: 4px;
      background: #E60000;
      border-radius: 2px;
      margin-bottom: 14px;
    }
    #rp .hdr {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 18px;
      padding-bottom: 12px;
      border-bottom: 1px solid #E4E4E0;
    }
    #rp .brand-row {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    #rp .kicker {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #E60000;
      margin: 0 0 2px;
    }
    #rp h1 {
      font-size: 20px;
      font-weight: 700;
      color: #111114;
      margin: 0;
      line-height: 1.2;
    }
    #rp .sub {
      margin: 3px 0 0;
      font-size: 11.5px;
      color: #52525B;
    }
    #rp .hdr-right {
      text-align: right;
      flex-shrink: 0;
    }
    #rp .status-title {
      font-size: 10px;
      color: #71717A;
      margin: 0 0 4px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    #rp .status-box {
      display: inline-block;
      border: 1px solid;
      border-radius: 5px;
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 700;
    }
    #rp .kpi-strip {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 9px;
      margin: 12px 0 14px;
    }
    #rp .kpi {
      background: #F8F8F6;
      border: 1px solid #E5E5E0;
      border-top: 2px solid #D4D4CE;
      border-radius: 6px;
      padding: 8px 11px;
    }
    #rp .kpi-accent {
      border-top-color: #E60000;
    }
    #rp .kpi-lbl {
      font-size: 10.5px;
      color: #64646C;
      margin: 0 0 2px;
    }
    #rp .kpi-num {
      font-family: "Liberation Mono", "Courier New", monospace;
      font-size: 15px;
      font-weight: 700;
      color: #111114;
      margin: 0;
    }
    #rp h2 {
      font-size: 13px;
      font-weight: 700;
      color: #111114;
      margin: 14px 0 7px;
      padding-bottom: 4px;
      border-bottom: 1px solid #E4E4E0;
    }
    #rp h2 .idx {
      font-family: "Liberation Mono", "Courier New", monospace;
      color: #E60000;
      margin-right: 6px;
      font-size: 11.5px;
    }
    #rp table {
      border-collapse: collapse;
      width: 100%;
      margin: 0 0 8px;
      border: 1px solid #E2E2DC;
    }
    #rp th, #rp td {
      border: 1px solid #E2E2DC;
      padding: 5.5px 8px;
      text-align: left;
      vertical-align: middle;
      font-size: 11px;
    }
    #rp thead th {
      background: #F4F4F1;
      color: #3F3F46;
      font-weight: 700;
      font-size: 10.5px;
    }
    #rp tbody th {
      background: #FAFAF8;
      color: #3F3F46;
      font-weight: 700;
      width: 148px;
    }
    #rp .striped tbody tr:nth-child(even) td {
      background: #FCFCFA;
    }
    #rp .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    #rp .col-title {
      font-weight: 700;
      color: #18181B;
    }
    #rp .mono {
      font-family: "Liberation Mono", "Courier New", monospace;
      font-variant-numeric: tabular-nums;
    }
    #rp .muted {
      color: #71717A;
    }
    #rp .reading-stack {
      line-height: 1.38;
      font-size: 9.8px;
      white-space: nowrap;
    }
    #rp .st {
      display: inline-block;
      font-family: "Liberation Mono", "Courier New", monospace;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.02em;
      border-radius: 3px;
      padding: 2px 6px;
      border: 1px solid transparent;
    }
    #rp .st-pass {
      color: #137A3A;
      background: #ECFDF5;
      border-color: #BBF7D0;
    }
    #rp .st-fail {
      color: #C0201B;
      background: #FEF2F2;
      border-color: #FECACA;
    }
    #rp .st-na, #rp .st-pend {
      color: #52525B;
      background: #F4F4F1;
      border-color: #E2E2DC;
    }
    #rp .num-list {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    #rp .num-row {
      display: flex;
      align-items: baseline;
      gap: 6px;
    }
    #rp .num-idx {
      font-family: "Liberation Mono", "Courier New", monospace;
      font-size: 10.5px;
      font-weight: 700;
      color: #71717A;
      min-width: 16px;
    }
    #rp .num-txt {
      color: #18181B;
    }
    #rp .note-box {
      background: #FAFAF8;
      border: 1px solid #E2E2DC;
      border-radius: 5px;
      padding: 8px 11px;
      font-size: 11.5px;
      color: #27272A;
      white-space: pre-wrap;
    }
    #rp .thumb-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    #rp .thumb-item {
      width: 108px;
      height: 80px;
      border: 1px solid #E2E2DC;
      border-radius: 4px;
      overflow: hidden;
      background: #F4F4F1;
    }
    #rp .thumb-item img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    #rp .file-chip {
      border: 1px solid #D4D4CE;
      background: #F8F8F6;
      border-radius: 4px;
      padding: 2px 7px;
      font-size: 10px;
      color: #3F3F46;
    }
    #rp .media-block {
      margin-bottom: 10px;
    }
    #rp .media-label {
      font-size: 11px;
      font-weight: 700;
      color: #3F3F46;
      margin-bottom: 4px;
    }
    #rp .footer {
      margin-top: 14px;
      padding-top: 8px;
      border-top: 1px solid #E4E4E0;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #71717A;
    }
  </style>

  <div class="top-rule"></div>
  <div class="hdr">
    <div class="brand-row">
      <svg width="34" height="34" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="50" r="47" fill="#E60000" />
        <path d="M65.5 16.5C41.5 19.5 26 38 26 60c0 13.5 10.5 23.5 24 23.5S74 73.5 74 60c0-12-8.5-21-20.5-22.5-3.5-8 1-16 12-21z" fill="#FFFFFF" />
      </svg>
      <div>
        <p class="kicker">Vodafone Rollout Acceptance</p>
        <h1>${escapeHtml(f.site || 'Untitled site')}</h1>
        <p class="sub">${escapeHtml(siteSubtitleParts.join(' · ') || 'Rollout site inspection dossier')}</p>
      </div>
    </div>
    <div class="hdr-right">
      <p class="status-title">Inspection Summary</p>
      <div class="status-box" style="${summaryStyle}">${escapeHtml(summary.label)}</div>
    </div>
  </div>

  <div class="kpi-strip">
    <div class="kpi kpi-accent">
      <p class="kpi-lbl">Checks Completed</p>
      <p class="kpi-num">${summary.done} / ${summary.total}</p>
    </div>
    <div class="kpi">
      <p class="kpi-lbl">Antennas Logged</p>
      <p class="kpi-num">${snapshot.a.length}</p>
    </div>
    <div class="kpi">
      <p class="kpi-lbl">Shortcomings</p>
      <p class="kpi-num">${totalShortcomings}</p>
    </div>
    <div class="kpi">
      <p class="kpi-lbl">Media Files</p>
      <p class="kpi-num">${totalMedia}</p>
    </div>
  </div>

  <h2><span class="idx">01</span> Site &amp; Infrastructure Profile</h2>
  <div class="grid-2">
    <table>
      <tbody>
        <tr><th>Site Number</th><td class="mono">${escapeHtml(f.site || '—')}</td></tr>
        <tr><th>Package</th><td>${escapeHtml(f.pk || '—')}</td></tr>
        <tr><th>Site Type</th><td>${escapeHtml(f.type ? `${f.shared ? 'Shared ' : ''}${f.type}` : f.shared ? 'Shared' : '—')}</td></tr>
        <tr><th>Inspection Date</th><td class="mono">${escapeHtml(f.date || '—')}</td></tr>
        <tr><th>Evaluator</th><td>${escapeHtml(f.ev || '—')}</td></tr>
      </tbody>
    </table>
    <table>
      <tbody>
        <tr><th>Contractor</th><td>${escapeHtml([f.con, f.ph].filter(Boolean).join(' · ') || '—')}</td></tr>
        <tr><th>GPS Coordinates</th><td class="mono">${escapeHtml(f.lat || f.lng ? `N ${f.lat || '—'}, E ${f.lng || '—'}` : '—')}</td></tr>
        <tr><th>Tower</th><td>${escapeHtml([f.tt, f.th && `${f.th} m`, f.tm].filter(Boolean).join(', ') || '—')}</td></tr>
        <tr><th>Power Type</th><td>${escapeHtml((f.pt === 'Other' ? f.po : f.pt) || '—')}</td></tr>
        <tr><th>Handover Visits</th><td>${escapeHtml([f.vc && 'Civil team', f.vk && 'Consultant'].filter(Boolean).join(', ') || 'None required')}</td></tr>
      </tbody>
    </table>
  </div>

  <h2><span class="idx">02</span> Acceptance Checks</h2>
  <table class="striped">
    <thead>
      <tr>
        <th style="width:152px">Check Item</th>
        <th style="width:218px">Reading</th>
        <th style="width:150px">Acceptance Limit</th>
        <th style="width:66px">Result</th>
        <th>Evidence</th>
      </tr>
    </thead>
    <tbody>${checkRowsHtml}</tbody>
  </table>

  <h2><span class="idx">03</span> Antennas &amp; SF6 Alignment</h2>
  <table class="striped">
    <thead>
      <tr>
        <th style="width:34px">#</th>
        <th style="width:48px">Sector</th>
        <th>Model / Ports</th>
        <th style="width:58px">Height</th>
        <th style="width:48px">Tilt</th>
        <th style="width:58px">Azimuth</th>
        <th style="width:62px">SF6 Match</th>
        <th style="width:124px">Media</th>
      </tr>
    </thead>
    <tbody>${antennaRowsHtml}</tbody>
  </table>

  <h2><span class="idx">04</span> Shortcomings &amp; Civil Dates</h2>
  <table>
    <tbody>
      <tr><th>Missing Materials</th><td>${formatNumberedList(snapshot.sm)}</td></tr>
      <tr><th>Missing Consultant Certificates</th><td>${formatNumberedList(snapshot.sc)}</td></tr>
      ${castingRowsHtml || '<tr><th>Concrete Casting</th><td class="muted">No casting dates recorded</td></tr>'}
    </tbody>
  </table>

  ${
    f.lay
      ? `<h2><span class="idx">05</span> Layout Notes</h2><div class="note-box">${escapeHtml(f.lay)}</div>`
      : ''
  }

  ${
    mediaSections
      ? `<h2><span class="idx">${f.lay ? '06' : '05'}</span> Attached Media Gallery</h2>${mediaSections}`
      : ''
  }

  <div class="footer">
    <span>Vodafone Site Acceptance Report</span>
    <span class="mono">${escapeHtml(f.site || 'Untitled site')} · ${escapeHtml(f.date || '')}</span>
  </div>`;
}
