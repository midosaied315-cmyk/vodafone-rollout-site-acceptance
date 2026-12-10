import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import type { MediaMap, SiteSnapshot } from '../types/acceptance';
import {
  CHECK_ITEMS,
  FOLDER_MAP,
  LIMITS,
  buildMediaPath,
  buildSf6SheetData,
  evaluateCheckStatus,
  formatLimit,
  formatReadingText,
  sanitizePathSegment,
} from './acceptanceRules';

import { buildPdfReportHtml } from './pdfTemplate';

const MIME: Record<string, string> = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pdf: 'application/pdf',
  zip: 'application/zip',
};

const escapeHtml = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

async function saveBlobFile(name: string, data: Blob | ArrayBuffer | Uint8Array): Promise<void> {
  const ext = name.split('.').pop() || '';
  const type = MIME[ext] || 'application/octet-stream';
  const blob =
    data instanceof Blob ? data.slice(0, data.size, type) : new Blob([data as BlobPart], { type });
  const file = new File([blob], name, { type });

  if (
    typeof navigator !== 'undefined' &&
    /iPhone|iPad|iPod/.test(navigator.userAgent) &&
    navigator.canShare &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
    }
  }

  const anchor = document.createElement('a');
  const url = URL.createObjectURL(blob);
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    anchor.remove();
  }, 5000);
}

function createThumbDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 320 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve('');
    };
    img.src = url;
  });
}

function siteSlug(snapshot: SiteSnapshot): string {
  return sanitizePathSegment(snapshot.f.site) || 'site';
}

export async function exportPdfReport(
  snapshot: SiteSnapshot,
  media: MediaMap,
  onStatus: (msg: string) => void,
): Promise<void> {
  onStatus('Preparing PDF…');
  const thumbs = new Map<File, string>();
  for (const file of Object.values(media).flat()) {
    if (/^image\//.test(file.type)) {
      const dataUrl = await createThumbDataUrl(file);
      if (dataUrl) thumbs.set(file, dataUrl);
    }
  }

  const html = buildPdfReportHtml(snapshot, media, thumbs);

  const container = document.createElement('div');
  container.id = 'rp';
  container.style.cssText = 'position:absolute;left:-10000px;top:0;width:794px;background:#fff;';
  container.innerHTML = html;
  document.body.append(container);

  try {
    await Promise.all(
      Array.from(container.querySelectorAll('img')).map((img) => img.decode().catch(() => {})),
    );
    const containerTop = container.getBoundingClientRect().top;
    const atomicBlocks = Array.from(
      container.querySelectorAll<HTMLElement>(
        '.hdr, .kpi-strip, .grid-2, h2, tr, .note-box, .media-block, .footer',
      ),
    ).map((el) => {
      const rect = el.getBoundingClientRect();
      return {
        tag: el.tagName,
        top: rect.top - containerTop,
        bottom: rect.bottom - containerTop,
      };
    });

    const scale = Math.min(
      2,
      Math.sqrt(12e6 / Math.max(1, container.offsetWidth * container.offsetHeight)),
    );
    const canvas = await html2canvas(container, {
      scale,
      backgroundColor: '#FFFFFF',
      onclone: (clonedDoc) => {
        // Strip external Tailwind v4 stylesheets containing oklch() in the cloned print document
        // so html2canvas renders #rp's pure hex CSS reliably in all browsers.
        clonedDoc
          .querySelectorAll('style, link[rel="stylesheet"]')
          .forEach((node) => {
            if (!node.closest('#rp')) {
              node.remove();
            }
          });
      },
    });
    const lastBlockBottom = atomicBlocks.length
      ? Math.max(...atomicBlocks.map((b) => b.bottom))
      : container.offsetHeight;
    const effectiveHeight = Math.min(
      canvas.height,
      Math.ceil((lastBlockBottom + 12) * scale),
    );

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pxPerMm = canvas.width / 210;
    const firstPageMaxPx = Math.floor(291 * pxPerMm);
    const nextPageMaxPx = Math.floor(281 * pxPerMm);
    const topMarginMm = 8;

    let y = 0;
    let pageIdx = 0;
    while (y < effectiveHeight) {
      const maxSlice = pageIdx === 0 ? firstPageMaxPx : nextPageMaxPx;
      let pageEnd = Math.min(effectiveHeight, y + maxSlice);

      if (pageEnd < effectiveHeight) {
        const endDomPx = pageEnd / scale;
        const startDomPx = y / scale;
        let adjustedEnd = pageEnd;
        for (const block of atomicBlocks) {
          if (block.top > startDomPx + 12 && block.top < endDomPx && block.bottom > endDomPx) {
            adjustedEnd = Math.floor((block.top - 4) * scale);
            break;
          }
          if (
            block.tag === 'H2' &&
            block.top > startDomPx + 12 &&
            block.bottom <= endDomPx &&
            endDomPx - block.bottom < 36
          ) {
            adjustedEnd = Math.floor((block.top - 4) * scale);
            break;
          }
        }
        if (adjustedEnd > y + 40) {
          pageEnd = adjustedEnd;
        }
      }

      const sliceHeight = Math.max(1, pageEnd - y);
      const slice = document.createElement('canvas');
      slice.width = canvas.width;
      slice.height = sliceHeight;
      const ctx = slice.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, slice.width, slice.height);
        ctx.drawImage(canvas, 0, y, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);
      }
      if (pageIdx > 0) pdf.addPage();
      const yOffsetMm = pageIdx === 0 ? 0 : topMarginMm;
      pdf.addImage(
        slice.toDataURL('image/jpeg', 0.92),
        'JPEG',
        0,
        yOffsetMm,
        210,
        sliceHeight / pxPerMm,
      );
      y = pageEnd;
      pageIdx += 1;
    }
    await saveBlobFile(`${siteSlug(snapshot)}.pdf`, pdf.output('blob'));
    onStatus('PDF exported');
  } finally {
    container.remove();
  }
}

export async function exportExcelWorkbook(
  snapshot: SiteSnapshot,
  media: MediaMap,
  onStatus: (msg: string) => void,
): Promise<void> {
  onStatus('Preparing Excel…');
  const f = snapshot.f;
  const wb = XLSX.utils.book_new();
  const addSheet = (name: string, rows: Array<Array<string | number | boolean>>) =>
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name);

  addSheet('Site', [
    ['Site number', f.site],
    ['Package', f.pk],
    ['Site type', (f.shared ? 'Shared ' : '') + f.type],
    ['Date', f.date],
    ['Evaluator', f.ev],
    ['Contractor', f.con],
    ['Contractor phone', f.ph],
    ['N', f.lat],
    ['E', f.lng],
    ['Tower type', f.tt],
    ['Tower height (m)', f.th],
    ['Tower manufacturer', f.tm],
    ['Power type', f.pt === 'Other' ? f.po : f.pt],
    ['Layout notes', f.lay],
    ['Civil team visit', f.vc ? 'Yes' : 'No'],
    ['Consultant visit', f.vk ? 'Yes' : 'No'],
  ]);

  addSheet(
    'Checks',
    [['Item', 'Reading', 'Limit', 'Result', 'Files']].concat(
      CHECK_ITEMS.map((c) => [
        c.title,
        formatReadingText(c, f),
        c.limit
          ? `${formatLimit(c.limit)} ${c.unit}${
              c.isThreePhase ? ` phase to earth, ${formatLimit(LIMITS.vv)} V phase to phase` : ''
            }`
          : '',
        evaluateCheckStatus(c, f) || 'pending',
        String((media[c.id] || []).length),
      ]),
    ),
  );

  addSheet(
    'Antennas',
    [['Sector', 'Antenna', 'Height (m)', 'Mechanical tilt (°)', 'Azimuth (°)', 'SF6 match']].concat(
      snapshot.a.map((a, i) => [a.sc || String(i + 1), a.t, a.h, a.m, a.z, a.s]),
    ),
  );

  addSheet(
    'Shortcomings',
    [['No.', 'Type', 'Item']].concat(
      snapshot.sm.map((item, i) => [String(i + 1), 'Material', item]),
      snapshot.sc.map((item, i) => [String(i + 1), 'Consultant certificate', item]),
    ),
  );

  addSheet(
    'Concrete casting',
    [['Element', 'Date']].concat(snapshot.c.map((c) => [c.l, c.d])),
  );

  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  await saveBlobFile(`${siteSlug(snapshot)}.xlsx`, out);
  onStatus('Excel exported');
}

async function buildStyledOoxmlWorkbook(
  sheetName: string,
  rows: Array<Array<string | number | null>>,
  merges: string[],
  colWidths: number[],
): Promise<Blob> {
  const colLetter = (j: number) => String.fromCharCode(65 + j);
  const xmlHeader = `<?xml version='1.0' encoding='UTF-8' standalone='yes'?>`;
  const mainNs = `xmlns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'`;
  const relNs = 'http://schemas.openxmlformats.org/';
  const zip = new JSZip();

  const sheetData = rows
    .map(
      (row, i) =>
        `<row r='${i + 1}'>${row
          .map((val, j) => {
            const cellStart = `<c r='${colLetter(j)}${i + 1}' s='${i === 0 || j === 0 ? 1 : 2}'`;
            if (typeof val === 'number') return `${cellStart}><v>${val}</v></c>`;
            if (val) return `${cellStart} t='inlineStr'><is><t>${escapeHtml(val)}</t></is></c>`;
            return `${cellStart}/>`;
          })
          .join('')}</row>`,
    )
    .join('');

  const border = `<border><left style='thin'/><right style='thin'/><top style='thin'/><bottom style='thin'/><diagonal/></border>`;

  zip.file(
    '[Content_Types].xml',
    `${xmlHeader}<Types xmlns='${relNs}package/2006/content-types'><Default Extension='rels' ContentType='application/vnd.openxmlformats-package.relationships+xml'/><Default Extension='xml' ContentType='application/xml'/><Override PartName='/xl/workbook.xml' ContentType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml'/><Override PartName='/xl/worksheets/sheet1.xml' ContentType='application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml'/><Override PartName='/xl/styles.xml' ContentType='application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml'/></Types>`,
  );
  zip.file(
    '_rels/.rels',
    `${xmlHeader}<Relationships xmlns='${relNs}package/2006/relationships'><Relationship Id='rId1' Type='${relNs}officeDocument/2006/relationships/officeDocument' Target='xl/workbook.xml'/></Relationships>`,
  );
  zip.file(
    'xl/workbook.xml',
    `${xmlHeader}<workbook ${mainNs} xmlns:r='${relNs}officeDocument/2006/relationships'><sheets><sheet name='${escapeHtml(
      sheetName,
    )}' sheetId='1' r:id='rId1'/></sheets></workbook>`,
  );
  zip.file(
    'xl/_rels/workbook.xml.rels',
    `${xmlHeader}<Relationships xmlns='${relNs}package/2006/relationships'><Relationship Id='rId1' Type='${relNs}officeDocument/2006/relationships/worksheet' Target='worksheets/sheet1.xml'/><Relationship Id='rId2' Type='${relNs}officeDocument/2006/relationships/styles' Target='styles.xml'/></Relationships>`,
  );
  zip.file(
    'xl/styles.xml',
    `${xmlHeader}<styleSheet ${mainNs}><fonts count='2'><font><sz val='11'/><name val='Calibri'/></font><font><b/><sz val='9'/><name val='Calibri'/></font></fonts><fills count='2'><fill><patternFill patternType='none'/></fill><fill><patternFill patternType='gray125'/></fill></fills><borders count='2'><border><left/><right/><top/><bottom/><diagonal/></border>${border}</borders><cellStyleXfs count='1'><xf numFmtId='0' fontId='0' fillId='0' borderId='0'/></cellStyleXfs><cellXfs count='3'><xf numFmtId='0' fontId='0' fillId='0' borderId='0' xfId='0'/><xf numFmtId='0' fontId='1' fillId='0' borderId='1' xfId='0' applyFont='1' applyBorder='1' applyAlignment='1'><alignment vertical='center' wrapText='1'/></xf><xf numFmtId='0' fontId='0' fillId='0' borderId='1' xfId='0' applyBorder='1' applyAlignment='1'><alignment vertical='center' wrapText='1'/></xf></cellXfs><cellStyles count='1'><cellStyle name='Normal' xfId='0' builtinId='0'/></cellStyles></styleSheet>`,
  );
  zip.file(
    'xl/worksheets/sheet1.xml',
    `${xmlHeader}<worksheet ${mainNs}><cols>${colWidths
      .map((w, j) => `<col min='${j + 1}' max='${j + 1}' width='${w}' customWidth='1'/>`)
      .join('')}</cols><sheetData>${sheetData}</sheetData>${
      merges.length
        ? `<mergeCells count='${merges.length}'>${merges
            .map((m) => `<mergeCell ref='${m}'/>`)
            .join('')}</mergeCells>`
        : ''
    }</worksheet>`,
  );

  return zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    mimeType: MIME.xlsx,
  });
}

export async function exportSf6Excel(
  snapshot: SiteSnapshot,
  onStatus: (msg: string) => void,
): Promise<void> {
  if (!snapshot.a.length) {
    onStatus('Add at least one antenna before exporting SF6.');
    return;
  }
  onStatus('Preparing SF6 Excel…');
  const { rows, merges } = buildSf6SheetData(snapshot);
  const blob = await buildStyledOoxmlWorkbook(
    'Sheet1 - الجدول ١',
    rows,
    merges,
    [8.9, 34.5, 8.9, 11.4, 8.9],
  );
  await saveBlobFile(`${siteSlug(snapshot)}_Revised_sf6.xlsx`, blob);
  onStatus('SF6 Excel exported');
}

export async function exportMediaZip(
  snapshot: SiteSnapshot,
  media: MediaMap,
  onStatus: (msg: string) => void,
): Promise<void> {
  const allEntries = Object.entries(media);
  const totalCount = allEntries.reduce((acc, [, files]) => acc + files.length, 0);
  if (!totalCount) {
    onStatus('Add photos or videos first.');
    return;
  }
  onStatus(`Zipping ${totalCount} files…`);
  const zip = new JSZip();
  allEntries.forEach(([bucketId, files]) => {
    files.forEach((file, idx) => {
      zip.file(
        buildMediaPath(snapshot.f.pk, snapshot.f.site, bucketId, idx, file.name, snapshot.a),
        file,
      );
    });
  });
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  await saveBlobFile(`${siteSlug(snapshot)}-media.zip`, blob);
  onStatus('Media ZIP exported');
}
