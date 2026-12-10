import { FileSpreadsheet, Plus, Trash2 } from 'lucide-react';
import type { AntennaEntry, MediaMap } from '../types/acceptance';
import {
  SectionPanel,
  inputClass,
  labelClass,
  monoInputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from './FormPrimitives';
import { MediaDropzone } from './MediaDropzone';

interface AntennasSectionProps {
  antennas: AntennaEntry[];
  media: MediaMap;
  onAddAntenna: () => void;
  onUpdateAntenna: (index: number, patch: Partial<AntennaEntry>) => void;
  onRemoveAntenna: (index: number) => void;
  onAddMedia: (bucketId: string, files: File[]) => void;
  onRemoveMedia: (bucketId: string, index: number) => void;
  onExportSf6: () => void;
}

export function AntennasSection({
  antennas,
  media,
  onAddAntenna,
  onUpdateAntenna,
  onRemoveAntenna,
  onAddMedia,
  onRemoveMedia,
  onExportSf6,
}: AntennasSectionProps) {
  return (
    <SectionPanel
      id="section-antennas"
      index="04"
      title="Antennas"
      subtitle="Sector heights, mechanical tilt, azimuths, and SF6 alignment"
      aside={
        <span className="font-mono-num text-xs font-medium text-neutral-500 dark:text-neutral-400">
          {antennas.length} {antennas.length === 1 ? 'antenna' : 'antennas'}
        </span>
      }
    >
      {antennas.length === 0 ? (
        <div className="py-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
          No antennas added yet. Add an antenna below to record sector geometry.
        </div>
      ) : (
        <div className="divide-y divide-neutral-200/80 dark:divide-neutral-800">
          {antennas.map((ant, idx) => (
            <div
              key={ant.b}
              className={idx === 0 ? 'pb-6' : 'py-6'}
              data-testid={`antenna-row-${idx}`}
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Antenna <span className="font-mono-num">{idx + 1}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => onRemoveAntenna(idx)}
                  aria-label={`Remove Antenna ${idx + 1}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-500 transition-colors hover:bg-red-50 hover:text-[#C81E1E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:text-neutral-400 dark:hover:bg-red-950/40 dark:hover:text-red-400 dark:focus-visible:outline-white"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <label className={labelClass}>
                  Sector
                  <input
                    type="number"
                    inputMode="numeric"
                    step="1"
                    placeholder={String(idx + 1)}
                    className={monoInputClass}
                    value={ant.sc}
                    onChange={(e) => onUpdateAntenna(idx, { sc: e.target.value })}
                  />
                </label>

                <label className={`${labelClass} lg:col-span-2`}>
                  Antenna
                  <input
                    type="text"
                    placeholder={idx > 0 ? 'Empty = same as the antenna above' : 'Model / ports'}
                    className={inputClass}
                    value={ant.t}
                    onChange={(e) => onUpdateAntenna(idx, { t: e.target.value })}
                  />
                </label>

                <label className={labelClass}>
                  Height (m)
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    placeholder="0.0"
                    className={monoInputClass}
                    value={ant.h}
                    onChange={(e) => onUpdateAntenna(idx, { h: e.target.value })}
                  />
                </label>

                <div className="grid grid-cols-2 gap-3 lg:col-span-1">
                  <label className={labelClass}>
                    Tilt (°)
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      aria-label={`Antenna ${idx + 1} Mechanical tilt`}
                      placeholder="0"
                      className={monoInputClass}
                      value={ant.m}
                      onChange={(e) => onUpdateAntenna(idx, { m: e.target.value })}
                    />
                  </label>
                  <label className={labelClass}>
                    Azimuth (°)
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      aria-label={`Antenna ${idx + 1} Azimuth`}
                      placeholder="0"
                      className={monoInputClass}
                      value={ant.z}
                      onChange={(e) => onUpdateAntenna(idx, { z: e.target.value })}
                    />
                  </label>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Match with SF6
                </span>
                <div
                  role="radiogroup"
                  aria-label={`Antenna ${idx + 1} match with SF6`}
                  className="grid grid-cols-2 gap-1.5 rounded-lg bg-neutral-100 p-1 sm:w-56 dark:bg-[#131519]"
                >
                  {(['yes', 'no'] as const).map((choice) => {
                    const active = ant.s === choice;
                    const activeStyle =
                      choice === 'yes'
                        ? 'bg-[#137A3A] text-white'
                        : 'bg-[#C0201B] text-white';
                    return (
                      <button
                        key={choice}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onUpdateAntenna(idx, { s: active ? '' : choice })}
                        className={`min-h-[38px] rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-white ${
                          active
                            ? activeStyle
                            : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
                        }`}
                      >
                        {choice === 'yes' ? 'Yes' : 'No'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <MediaDropzone
                bucketId={ant.b}
                files={media[ant.b] || []}
                onAddFiles={onAddMedia}
                onRemoveFile={onRemoveMedia}
              />
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-4 dark:border-neutral-800/80">
        <button type="button" onClick={onAddAntenna} className={secondaryButtonClass}>
          <Plus className="h-4 w-4 text-[#E60000]" aria-hidden="true" />
          <span>Add antenna</span>
        </button>

        <button type="button" onClick={onExportSf6} className={primaryButtonClass}>
          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
          <span>Revised SF6 (Excel)</span>
        </button>
      </div>
    </SectionPanel>
  );
}
