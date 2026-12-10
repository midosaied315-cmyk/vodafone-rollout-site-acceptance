/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Archive, FileSpreadsheet, FileText, Plus } from 'lucide-react';
import type {
  AcceptanceDB,
  AntennaEntry,
  CastEntry,
  MediaMap,
  SiteFields,
  SiteSnapshot,
} from './types/acceptance';
import {
  createDefaultSnapshot,
  createId,
  summarizeChecks,
} from './utils/acceptanceRules';
import {
  deleteSiteMedia,
  getSiteMedia,
  loadDB,
  loadThemePreference,
  putSiteMedia,
  saveDB,
  saveThemePreference,
} from './utils/storage';
import {
  exportExcelWorkbook,
  exportMediaZip,
  exportPdfReport,
  exportSf6Excel,
} from './utils/exporters';
import { InspectionSidebar } from './components/InspectionSidebar';
import { SiteSection } from './components/SiteSection';
import {
  LayoutSection,
  PowerSection,
  TowerSection,
} from './components/TowerLayoutPowerSections';
import { AntennasSection } from './components/AntennasSection';
import { ChecksSection } from './components/ChecksSection';
import {
  CastingSection,
  ShortcomingsSection,
  VisitsSection,
} from './components/HandoverSections';

export default function App() {
  const [db, setDb] = useState<AcceptanceDB>(() => loadDB());
  const [mediaBySite, setMediaBySite] = useState<Record<string, MediaMap>>({});
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [deleteArmed, setDeleteArmed] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const deleteTimerRef = useRef<number | null>(null);
  const statusTimerRef = useRef<number | null>(null);

  const activeSiteId = db.cur;
  const activeSnapshot: SiteSnapshot = db.s[activeSiteId] ?? createDefaultSnapshot();
  const activeMedia: MediaMap = mediaBySite[activeSiteId] ?? {};

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  // Persist DB on every update
  useEffect(() => {
    saveDB(db);
  }, [db]);

  // Hydrate IndexedDB media when switching sites
  useEffect(() => {
    let cancelled = false;
    if (mediaBySite[activeSiteId]) return;
    getSiteMedia(activeSiteId).then((loaded) => {
      if (!cancelled) {
        setMediaBySite((prev) => ({ ...prev, [activeSiteId]: loaded }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeSiteId, mediaBySite]);

  useEffect(() => {
    return () => {
      if (deleteTimerRef.current) window.clearTimeout(deleteTimerRef.current);
      if (statusTimerRef.current) window.clearTimeout(statusTimerRef.current);
    };
  }, []);

  const notify = useCallback((msg: string) => {
    setStatusMessage(msg);
    if (statusTimerRef.current) window.clearTimeout(statusTimerRef.current);
    statusTimerRef.current = window.setTimeout(() => {
      setStatusMessage(null);
    }, 4500);
  }, []);

  const updateCurrentSnapshot = useCallback(
    (updater: (prev: SiteSnapshot) => SiteSnapshot) => {
      setDb((prev) => {
        const current = prev.s[prev.cur] ?? createDefaultSnapshot();
        return {
          ...prev,
          s: {
            ...prev.s,
            [prev.cur]: updater(current),
          },
        };
      });
    },
    [],
  );

  const handleFieldChange = useCallback(
    <K extends keyof SiteFields>(key: K, value: SiteFields[K]) => {
      updateCurrentSnapshot((prev) => ({
        ...prev,
        f: {
          ...prev.f,
          [key]: value,
        },
      }));
    },
    [updateCurrentSnapshot],
  );

  const handleAddMedia = useCallback(
    (bucketId: string, added: File[]) => {
      setMediaBySite((prev) => {
        const siteMedia = prev[activeSiteId] ?? {};
        const nextFiles = [...(siteMedia[bucketId] ?? []), ...added];
        void putSiteMedia(activeSiteId, bucketId, nextFiles).catch(() =>
          notify('Could not keep media on this device'),
        );
        return {
          ...prev,
          [activeSiteId]: {
            ...siteMedia,
            [bucketId]: nextFiles,
          },
        };
      });
    },
    [activeSiteId, notify],
  );

  const handleRemoveMedia = useCallback(
    (bucketId: string, index: number) => {
      setMediaBySite((prev) => {
        const siteMedia = prev[activeSiteId] ?? {};
        const nextFiles = (siteMedia[bucketId] ?? []).filter((_, i) => i !== index);
        void putSiteMedia(activeSiteId, bucketId, nextFiles).catch(() =>
          notify('Could not update media on this device'),
        );
        return {
          ...prev,
          [activeSiteId]: {
            ...siteMedia,
            [bucketId]: nextFiles,
          },
        };
      });
    },
    [activeSiteId, notify],
  );

  const handleAddAntenna = useCallback(() => {
    updateCurrentSnapshot((prev) => ({
      ...prev,
      a: [
        ...prev.a,
        { sc: '', t: '', h: '', z: '', m: '', b: createId('a'), s: '' },
      ],
    }));
  }, [updateCurrentSnapshot]);

  const handleUpdateAntenna = useCallback(
    (index: number, patch: Partial<AntennaEntry>) => {
      updateCurrentSnapshot((prev) => ({
        ...prev,
        a: prev.a.map((item, i) => (i === index ? { ...item, ...patch } : item)),
      }));
    },
    [updateCurrentSnapshot],
  );

  const handleRemoveAntenna = useCallback(
    (index: number) => {
      const target = activeSnapshot.a[index];
      if (target) {
        setMediaBySite((prev) => {
          const siteMedia = { ...(prev[activeSiteId] ?? {}) };
          delete siteMedia[target.b];
          void putSiteMedia(activeSiteId, target.b, []);
          return { ...prev, [activeSiteId]: siteMedia };
        });
      }
      updateCurrentSnapshot((prev) => ({
        ...prev,
        a: prev.a.filter((_, i) => i !== index),
      }));
    },
    [activeSiteId, activeSnapshot.a, updateCurrentSnapshot],
  );

  const handleAddCast = useCallback(() => {
    updateCurrentSnapshot((prev) => ({
      ...prev,
      c: [...prev.c, { l: '', d: '' }],
    }));
  }, [updateCurrentSnapshot]);

  const handleUpdateCast = useCallback(
    (index: number, patch: Partial<CastEntry>) => {
      updateCurrentSnapshot((prev) => ({
        ...prev,
        c: prev.c.map((item, i) => (i === index ? { ...item, ...patch } : item)),
      }));
    },
    [updateCurrentSnapshot],
  );

  const handleRemoveCast = useCallback(
    (index: number) => {
      updateCurrentSnapshot((prev) => ({
        ...prev,
        c: prev.c.filter((_, i) => i !== index),
      }));
    },
    [updateCurrentSnapshot],
  );

  const handleNewSite = () => {
    const id = createId('s');
    setDeleteArmed(false);
    setDb((prev) => ({
      cur: id,
      ids: [...prev.ids, id],
      s: { ...prev.s, [id]: createDefaultSnapshot() },
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSite = (siteId: string) => {
    setDeleteArmed(false);
    setDb((prev) => ({
      ...prev,
      cur: siteId,
      s: prev.s[siteId] ? prev.s : { ...prev.s, [siteId]: createDefaultSnapshot() },
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSite = () => {
    if (!deleteArmed) {
      setDeleteArmed(true);
      if (deleteTimerRef.current) window.clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = window.setTimeout(() => {
        setDeleteArmed(false);
      }, 3000);
      return;
    }

    if (deleteTimerRef.current) window.clearTimeout(deleteTimerRef.current);
    setDeleteArmed(false);

    const idToDelete = activeSiteId;
    void deleteSiteMedia(idToDelete);
    setMediaBySite((prev) => {
      const next = { ...prev };
      delete next[idToDelete];
      return next;
    });

    setDb((prev) => {
      const remaining = prev.ids.filter((id) => id !== idToDelete);
      const nextSites = { ...prev.s };
      delete nextSites[idToDelete];

      if (!remaining.length) {
        const freshId = createId('s');
        return {
          cur: freshId,
          ids: [freshId],
          s: { [freshId]: createDefaultSnapshot() },
        };
      }
      return {
        cur: remaining[0],
        ids: remaining,
        s: nextSites,
      };
    });
  };

  const runExport = async (kind: 'pdf' | 'excel' | 'sf6' | 'zip') => {
    if (exporting) return;
    setExporting(kind);
    try {
      if (kind === 'pdf') {
        await exportPdfReport(activeSnapshot, activeMedia, notify);
      } else if (kind === 'excel') {
        await exportExcelWorkbook(activeSnapshot, activeMedia, notify);
      } else if (kind === 'sf6') {
        await exportSf6Excel(activeSnapshot, notify);
      } else {
        await exportMediaZip(activeSnapshot, activeMedia, notify);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      notify(`Export failed: ${msg}`);
    } finally {
      setExporting(null);
    }
  };

  const summary = summarizeChecks(activeSnapshot.f);

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#17171A] dark:bg-[#111215] dark:text-[#F2F2EF]">
      {/* Top Bar Contract: Brand — 4 Single-line Nav Links — 1 Primary Action */}
      <header className="sticky top-0 z-30 h-14 border-b border-neutral-200/90 bg-white/95 backdrop-blur-md dark:border-neutral-800 dark:bg-[#16181D]/95">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:gap-8 sm:px-6">
          <a
            href="#section-site"
            className="flex items-center gap-2.5 text-[15px] font-bold tracking-[-0.01em] text-neutral-950 whitespace-nowrap shrink-0 sm:text-base dark:text-white"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 100 100"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <circle cx="50" cy="50" r="47" fill="#E60000" />
              <path
                d="M65.5 16.5C41.5 19.5 26 38 26 60c0 13.5 10.5 23.5 24 23.5S74 73.5 74 60c0-12-8.5-21-20.5-22.5-3.5-8 1-16 12-21z"
                fill="#FFFFFF"
              />
            </svg>
            <span>Vodafone Site Acceptance</span>
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden items-center gap-6 text-sm font-medium text-neutral-600 md:flex dark:text-neutral-400"
          >
            <a
              href="#section-site"
              className="transition-colors hover:text-neutral-950 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Site
            </a>
            <a
              href="#section-antennas"
              className="transition-colors hover:text-neutral-950 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Antennas
            </a>
            <a
              href="#section-checks"
              className="transition-colors hover:text-neutral-950 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Checks
            </a>
            <a
              href="#section-visits"
              className="transition-colors hover:text-neutral-950 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Handover
            </a>
          </nav>

          <button
            type="button"
            onClick={handleNewSite}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#E60000] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#CC0000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E60000] whitespace-nowrap shrink-0 sm:px-3.5 sm:text-sm"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>New site</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6 lg:pb-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.01em] text-neutral-950 text-balance sm:text-3xl dark:text-white">
              Site acceptance
            </h1>
            <p className="mt-1.5 text-sm text-neutral-500 dark:text-neutral-400">
              Vodafone rollout sites · Field inspection, limit verification, and handover deliverables
            </p>
          </div>
          {statusMessage && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 lg:hidden dark:border-neutral-700 dark:bg-[#191B20] dark:text-neutral-200"
            >
              {statusMessage}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[272px_minmax(0,1fr)] lg:gap-8">
          <InspectionSidebar
            db={db}
            snapshot={activeSnapshot}
            media={activeMedia}
            theme={theme}
            deleteArmed={deleteArmed}
            exporting={exporting}
            statusMessage={statusMessage}
            onSelectSite={handleSelectSite}
            onDeleteSite={handleDeleteSite}
            onToggleTheme={setTheme}
            onExportPdf={() => void runExport('pdf')}
            onExportExcel={() => void runExport('excel')}
            onExportSf6={() => void runExport('sf6')}
            onExportZip={() => void runExport('zip')}
          />

          <div className="space-y-6">
            <SiteSection
              fields={activeSnapshot.f}
              mediaFiles={activeMedia.site || []}
              onChangeField={handleFieldChange}
              onAddMedia={handleAddMedia}
              onRemoveMedia={handleRemoveMedia}
              onNotify={notify}
            />

            <TowerSection
              fields={activeSnapshot.f}
              mediaFiles={activeMedia.tower || []}
              onChangeField={handleFieldChange}
              onAddMedia={handleAddMedia}
              onRemoveMedia={handleRemoveMedia}
            />

            <LayoutSection
              fields={activeSnapshot.f}
              mediaFiles={activeMedia.lay || []}
              onChangeField={handleFieldChange}
              onAddMedia={handleAddMedia}
              onRemoveMedia={handleRemoveMedia}
            />

            <AntennasSection
              antennas={activeSnapshot.a}
              media={activeMedia}
              onAddAntenna={handleAddAntenna}
              onUpdateAntenna={handleUpdateAntenna}
              onRemoveAntenna={handleRemoveAntenna}
              onAddMedia={handleAddMedia}
              onRemoveMedia={handleRemoveMedia}
              onExportSf6={() => void runExport('sf6')}
            />

            <PowerSection
              fields={activeSnapshot.f}
              mediaFiles={activeMedia.ptype || []}
              onChangeField={handleFieldChange}
              onAddMedia={handleAddMedia}
              onRemoveMedia={handleRemoveMedia}
            />

            <ChecksSection
              fields={activeSnapshot.f}
              media={activeMedia}
              onChangeField={handleFieldChange}
              onAddMedia={handleAddMedia}
              onRemoveMedia={handleRemoveMedia}
            />

            <ShortcomingsSection
              missingMaterials={activeSnapshot.sm}
              missingCertificates={activeSnapshot.sc}
              mediaFiles={activeMedia.short || []}
              onChangeMaterials={(items) =>
                updateCurrentSnapshot((prev) => ({ ...prev, sm: items }))
              }
              onChangeCertificates={(items) =>
                updateCurrentSnapshot((prev) => ({ ...prev, sc: items }))
              }
              onAddMedia={handleAddMedia}
              onRemoveMedia={handleRemoveMedia}
            />

            <CastingSection
              castings={activeSnapshot.c}
              mediaFiles={activeMedia.cast || []}
              onAddCast={handleAddCast}
              onUpdateCast={handleUpdateCast}
              onRemoveCast={handleRemoveCast}
              onAddMedia={handleAddMedia}
              onRemoveMedia={handleRemoveMedia}
            />

            <VisitsSection
              fields={activeSnapshot.f}
              media={activeMedia}
              onChangeField={handleFieldChange}
              onAddMedia={handleAddMedia}
              onRemoveMedia={handleRemoveMedia}
            />
          </div>
        </div>
      </main>

      {/* Mobile Compact Sticky Export Bar (56px header + 58px footer = 114px <= 15% of 844px) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 px-3 py-2 backdrop-blur-md lg:hidden dark:border-neutral-800 dark:bg-[#16181D]/95">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <span
            className={`hidden text-xs font-semibold sm:inline-block sm:mr-auto ${
              summary.tone === 'fail'
                ? 'text-[#C0201B] dark:text-[#FF7168]'
                : summary.tone === 'pass'
                  ? 'text-[#137A3A] dark:text-[#4ADE80]'
                  : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            {summary.label}
          </span>

          <button
            type="button"
            onClick={() => void runExport('pdf')}
            disabled={exporting !== null}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#E60000] px-3 text-xs font-semibold text-white whitespace-nowrap"
          >
            <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{exporting === 'pdf' ? 'PDF…' : 'PDF'}</span>
          </button>

          <button
            type="button"
            onClick={() => void runExport('excel')}
            disabled={exporting !== null}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-900 whitespace-nowrap dark:border-neutral-700 dark:bg-[#1E2026] dark:text-neutral-100"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-[#137A3A]" aria-hidden="true" />
            <span>{exporting === 'excel' ? 'Excel…' : 'Excel'}</span>
          </button>

          <button
            type="button"
            onClick={() => void runExport('zip')}
            disabled={exporting !== null}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-800 whitespace-nowrap dark:border-neutral-700 dark:bg-[#1E2026] dark:text-neutral-200"
          >
            <Archive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{exporting === 'zip' ? 'ZIP…' : 'Media ZIP'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
