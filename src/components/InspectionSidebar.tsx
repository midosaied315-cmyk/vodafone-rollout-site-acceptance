import {
  Archive,
  FileSpreadsheet,
  FileText,
  Moon,
  Sun,
  Trash2,
} from 'lucide-react';
import type { AcceptanceDB, MediaMap, SiteSnapshot } from '../types/acceptance';
import { summarizeChecks } from '../utils/acceptanceRules';
import { primaryButtonClass, secondaryButtonClass } from './FormPrimitives';

interface InspectionSidebarProps {
  db: AcceptanceDB;
  snapshot: SiteSnapshot;
  media: MediaMap;
  theme: 'light' | 'dark';
  deleteArmed: boolean;
  exporting: string | null;
  statusMessage: string | null;
  onSelectSite: (siteId: string) => void;
  onDeleteSite: () => void;
  onToggleTheme: (next: 'light' | 'dark') => void;
  onExportPdf: () => void;
  onExportExcel: () => void;
  onExportSf6: () => void;
  onExportZip: () => void;
}

const SECTION_LINKS = [
  { href: '#section-site', num: '01', label: 'Site details' },
  { href: '#section-tower', num: '02', label: 'Tower' },
  { href: '#section-layout', num: '03', label: 'Layout' },
  { href: '#section-antennas', num: '04', label: 'Antennas' },
  { href: '#section-power', num: '05', label: 'Power' },
  { href: '#section-checks', num: '06', label: 'Acceptance checks' },
  { href: '#section-shortcomings', num: '07', label: 'Shortcomings' },
  { href: '#section-casting', num: '08', label: 'Concrete casting' },
  { href: '#section-visits', num: '09', label: 'Handover visits' },
];

export function InspectionSidebar({
  db,
  snapshot,
  media,
  theme,
  deleteArmed,
  exporting,
  statusMessage,
  onSelectSite,
  onDeleteSite,
  onToggleTheme,
  onExportPdf,
  onExportExcel,
  onExportSf6,
  onExportZip,
}: InspectionSidebarProps) {
  const summary = summarizeChecks(snapshot.f);
  const totalMediaCount = Object.values(media).reduce((acc, files) => acc + files.length, 0);
  const progressPct = Math.round((summary.done / summary.total) * 100);

  return (
    <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
      {/* Site Switcher & Theme Control */}
      <div className="rounded-xl border border-neutral-200/90 bg-white p-3.5 dark:border-neutral-800 dark:bg-[#191B20]">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="site-selector"
            className="text-xs font-medium tracking-wide text-neutral-500 dark:text-neutral-400"
          >
            Current site
          </label>
          <span className="font-mono-num text-xs text-neutral-400 dark:text-neutral-500">
            {db.ids.length} {db.ids.length === 1 ? 'site' : 'sites'}
          </span>
        </div>

        <select
          id="site-selector"
          value={db.cur}
          onChange={(e) => onSelectSite(e.target.value)}
          className="mt-1.5 w-full min-h-[42px] rounded-lg border border-neutral-200 bg-[#F9F9F8] px-3 py-2 text-sm font-medium text-neutral-900 focus:border-[#E60000] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E60000]/15 dark:border-neutral-700/80 dark:bg-[#131519] dark:text-neutral-100 dark:focus:border-[#FF3B3B]"
        >
          {db.ids.map((id) => {
            const siteName = db.s[id]?.f?.site?.trim() || 'Untitled site';
            return (
              <option key={id} value={id}>
                {siteName}
              </option>
            );
          })}
        </select>

        <div className="mt-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={onDeleteSite}
            className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-white ${
              deleteArmed
                ? 'border-[#C0201B] bg-[#C0201B] text-white'
                : 'border-neutral-200 bg-white text-neutral-700 hover:border-red-200 hover:bg-red-50 hover:text-[#C0201B] dark:border-neutral-700 dark:bg-[#1E2026] dark:text-neutral-300 dark:hover:border-red-900 dark:hover:bg-red-950/40 dark:hover:text-red-400'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{deleteArmed ? 'Tap again to delete' : 'Delete site'}</span>
          </button>

          <div
            role="group"
            aria-label="Theme preference"
            className="inline-flex min-h-[42px] items-center rounded-lg border border-neutral-200 bg-neutral-100 p-1 dark:border-neutral-700 dark:bg-[#131519]"
          >
            <button
              type="button"
              aria-label="Light mode"
              aria-pressed={theme === 'light'}
              onClick={() => onToggleTheme('light')}
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                theme === 'light'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
              }`}
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Dark mode"
              aria-pressed={theme === 'dark'}
              onClick={() => onToggleTheme('dark')}
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                theme === 'dark'
                  ? 'bg-[#262932] text-white shadow-xs'
                  : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Inspection Readiness Summary */}
      <div className="rounded-xl border border-neutral-200/90 bg-white p-3.5 dark:border-neutral-800 dark:bg-[#191B20]">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Inspection status
          </span>
          <span className="font-mono-num text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            {summary.done}/{summary.total}
          </span>
        </div>

        <p
          data-testid="checks-summary-text"
          className={`mt-1 text-sm font-semibold ${
            summary.tone === 'fail'
              ? 'text-[#C0201B] dark:text-[#FF7168]'
              : summary.tone === 'pass'
                ? 'text-[#137A3A] dark:text-[#4ADE80]'
                : 'text-neutral-800 dark:text-neutral-200'
          }`}
        >
          {summary.label}
        </p>

        <div
          className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800"
          aria-hidden="true"
        >
          <div
            className={`h-full transition-all duration-200 ${
              summary.tone === 'fail'
                ? 'bg-[#C0201B]'
                : summary.tone === 'pass'
                  ? 'bg-[#137A3A]'
                  : 'bg-[#E60000]'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-2.5 flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <span>
            Antennas: <strong className="font-mono-num text-neutral-800 dark:text-neutral-200">{snapshot.a.length}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Media: <strong className="font-mono-num text-neutral-800 dark:text-neutral-200">{totalMediaCount}</strong>
          </span>
        </div>
      </div>

      {/* Desktop Section Quick Jump */}
      <nav
        aria-label="Inspection sections"
        className="hidden rounded-xl border border-neutral-200/90 bg-white p-2.5 lg:block dark:border-neutral-800 dark:bg-[#191B20]"
      >
        <ul className="space-y-0.5">
          {SECTION_LINKS.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] text-neutral-600 transition-colors hover:bg-neutral-100/80 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800/60 dark:hover:text-neutral-100"
              >
                <span className="font-mono-num text-xs text-neutral-400 dark:text-neutral-500">
                  {item.num}
                </span>
                <span className="truncate font-medium">{item.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* Desktop Export Actions */}
      <div className="hidden rounded-xl border border-neutral-200/90 bg-white p-3.5 lg:block dark:border-neutral-800 dark:bg-[#191B20]">
        <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
          Export deliverables
        </p>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExportPdf}
            disabled={exporting !== null}
            className={`${primaryButtonClass} col-span-2`}
          >
            <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{exporting === 'pdf' ? 'Preparing PDF…' : 'Export PDF'}</span>
          </button>

          <button
            type="button"
            onClick={onExportExcel}
            disabled={exporting !== null}
            className={`${secondaryButtonClass} px-2.5 text-xs`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-[#137A3A]" aria-hidden="true" />
            <span>{exporting === 'excel' ? 'Excel…' : 'Excel'}</span>
          </button>

          <button
            type="button"
            onClick={onExportSf6}
            disabled={exporting !== null}
            className={`${secondaryButtonClass} px-2.5 text-xs`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-[#E60000]" aria-hidden="true" />
            <span>{exporting === 'sf6' ? 'SF6…' : 'SF6 Excel'}</span>
          </button>

          <button
            type="button"
            onClick={onExportZip}
            disabled={exporting !== null}
            className={`${secondaryButtonClass} col-span-2 text-xs`}
          >
            <Archive className="h-3.5 w-3.5 shrink-0 text-neutral-500" aria-hidden="true" />
            <span>{exporting === 'zip' ? 'Zipping files…' : `Media ZIP (${totalMediaCount})`}</span>
          </button>
        </div>

        {statusMessage && (
          <p
            role="status"
            aria-live="polite"
            className="mt-2.5 text-xs font-medium text-neutral-600 dark:text-neutral-300"
          >
            {statusMessage}
          </p>
        )}
      </div>
    </aside>
  );
}
