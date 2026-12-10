import { Plus, Trash2, X } from 'lucide-react';
import type { CastEntry, MediaMap, SiteFields } from '../types/acceptance';
import {
  SectionPanel,
  inputClass,
  labelClass,
  monoInputClass,
  secondaryButtonClass,
} from './FormPrimitives';
import { MediaDropzone } from './MediaDropzone';

interface ShortcomingsSectionProps {
  missingMaterials: string[];
  missingCertificates: string[];
  mediaFiles: File[];
  onChangeMaterials: (items: string[]) => void;
  onChangeCertificates: (items: string[]) => void;
  onAddMedia: (bucketId: string, files: File[]) => void;
  onRemoveMedia: (bucketId: string, index: number) => void;
}

function AutoExpandList({
  title,
  placeholder,
  items,
  onChange,
  testIdPrefix,
}: {
  title: string;
  placeholder: string;
  items: string[];
  onChange: (next: string[]) => void;
  testIdPrefix: string;
}) {
  // Always keep a trailing blank row for frictionless field entry
  const displayRows = items.length === 0 || items[items.length - 1].trim() !== '' ? [...items, ''] : items;

  const handleUpdate = (idx: number, val: string) => {
    const next = [...displayRows];
    next[idx] = val;
    // Strip trailing extra blanks while keeping filled values intact
    const cleaned = next.filter((item, i) => item.trim() !== '' || i === next.length - 1);
    onChange(cleaned.filter((item) => item.trim() !== ''));
  };

  const handleRemove = (idx: number) => {
    const next = displayRows.filter((_, i) => i !== idx);
    onChange(next.filter((item) => item.trim() !== ''));
  };

  return (
    <div>
      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{title}</h3>
      <div className="mt-2.5 space-y-2.5">
        {displayRows.map((val, idx) => (
          <div key={`${testIdPrefix}-${idx}`} className="flex items-center gap-2.5">
            <span className="font-mono-num w-6 text-right text-xs font-medium text-neutral-400 dark:text-neutral-500">
              {idx + 1}.
            </span>
            <input
              type="text"
              placeholder={placeholder}
              aria-label={`${title} item ${idx + 1}`}
              data-testid={`${testIdPrefix}-input-${idx}`}
              className="min-h-[44px] flex-1 rounded-lg border border-neutral-200 bg-[#F9F9F8] px-3 py-2 text-[15px] text-neutral-900 placeholder:text-neutral-400 transition-colors focus:border-[#E60000] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E60000]/15 dark:border-neutral-700/80 dark:bg-[#131519] dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-[#FF3B3B] dark:focus:bg-[#181A20]"
              value={val}
              onChange={(e) => handleUpdate(idx, e.target.value)}
            />
            <button
              type="button"
              aria-label={`Remove ${title} item ${idx + 1}`}
              onClick={() => handleRemove(idx)}
              className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#C0201B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-700 dark:bg-[#1E2026] dark:text-neutral-400 dark:hover:border-red-900 dark:hover:bg-red-950/40 dark:hover:text-red-400 dark:focus-visible:outline-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ShortcomingsSection({
  missingMaterials,
  missingCertificates,
  mediaFiles,
  onChangeMaterials,
  onChangeCertificates,
  onAddMedia,
  onRemoveMedia,
}: ShortcomingsSectionProps) {
  return (
    <SectionPanel
      id="section-shortcomings"
      index="07"
      title="Site shortcomings"
      subtitle="Outstanding materials and missing consultant sign-offs"
    >
      <div className="space-y-6">
        <AutoExpandList
          title="Missing materials"
          placeholder="Missing material"
          items={missingMaterials}
          onChange={onChangeMaterials}
          testIdPrefix="material"
        />

        <div className="border-t border-neutral-100 pt-5 dark:border-neutral-800/80">
          <AutoExpandList
            title="Missing consultant certificates"
            placeholder="Missing certificate"
            items={missingCertificates}
            onChange={onChangeCertificates}
            testIdPrefix="certificate"
          />
        </div>
      </div>

      <MediaDropzone
        bucketId="short"
        files={mediaFiles}
        onAddFiles={onAddMedia}
        onRemoveFile={onRemoveMedia}
      />
    </SectionPanel>
  );
}

interface CastingSectionProps {
  castings: CastEntry[];
  mediaFiles: File[];
  onAddCast: () => void;
  onUpdateCast: (index: number, patch: Partial<CastEntry>) => void;
  onRemoveCast: (index: number) => void;
  onAddMedia: (bucketId: string, files: File[]) => void;
  onRemoveMedia: (bucketId: string, index: number) => void;
}

export function CastingSection({
  castings,
  mediaFiles,
  onAddCast,
  onUpdateCast,
  onRemoveCast,
  onAddMedia,
  onRemoveMedia,
}: CastingSectionProps) {
  return (
    <SectionPanel
      id="section-casting"
      index="08"
      title="Concrete casting dates"
      subtitle="Foundation and civil pour dates"
    >
      {castings.length > 0 && (
        <div className="divide-y divide-neutral-200/80 dark:divide-neutral-800">
          {castings.map((item, idx) => (
            <div
              key={`cast-${idx}`}
              className={`grid grid-cols-1 gap-3 sm:grid-cols-[1fr_200px_auto] sm:items-end ${
                idx === 0 ? 'pb-4' : 'py-4'
              }`}
            >
              <label className={labelClass}>
                Element
                <input
                  type="text"
                  placeholder="Foundation"
                  className={inputClass}
                  value={item.l}
                  onChange={(e) => onUpdateCast(idx, { l: e.target.value })}
                />
              </label>

              <label className={labelClass}>
                Date
                <input
                  type="date"
                  className={monoInputClass}
                  value={item.d}
                  onChange={(e) => onUpdateCast(idx, { d: e.target.value })}
                />
              </label>

              <button
                type="button"
                onClick={() => onRemoveCast(idx)}
                aria-label={`Remove casting entry ${idx + 1}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#C0201B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-700 dark:bg-[#1E2026] dark:text-neutral-300 dark:hover:border-red-900 dark:hover:bg-red-950/40 dark:hover:text-red-400 dark:focus-visible:outline-white"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-2">
        <button type="button" onClick={onAddCast} className={secondaryButtonClass}>
          <Plus className="h-4 w-4 text-[#E60000]" aria-hidden="true" />
          <span>Add date</span>
        </button>
      </div>

      <MediaDropzone
        bucketId="cast"
        files={mediaFiles}
        onAddFiles={onAddMedia}
        onRemoveFile={onRemoveMedia}
      />
    </SectionPanel>
  );
}

interface VisitsSectionProps {
  fields: SiteFields;
  media: MediaMap;
  onChangeField: <K extends keyof SiteFields>(key: K, value: SiteFields[K]) => void;
  onAddMedia: (bucketId: string, files: File[]) => void;
  onRemoveMedia: (bucketId: string, index: number) => void;
}

export function VisitsSection({
  fields,
  media,
  onChangeField,
  onAddMedia,
  onRemoveMedia,
}: VisitsSectionProps) {
  return (
    <SectionPanel
      id="section-visits"
      index="09"
      title="Required handover visits"
      subtitle="Sign-off visits required prior to final acceptance"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg border border-neutral-200 bg-[#F9F9F8] px-4 py-2.5 text-sm font-medium text-neutral-800 transition-colors hover:border-neutral-300 dark:border-neutral-700/80 dark:bg-[#131519] dark:text-neutral-200 dark:hover:border-neutral-600">
          <input
            type="checkbox"
            className="h-5 w-5 rounded border-neutral-300 accent-[#E60000]"
            checked={Boolean(fields.vc)}
            onChange={(e) => onChangeField('vc', e.target.checked)}
          />
          <span>Civil team</span>
        </label>

        <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg border border-neutral-200 bg-[#F9F9F8] px-4 py-2.5 text-sm font-medium text-neutral-800 transition-colors hover:border-neutral-300 dark:border-neutral-700/80 dark:bg-[#131519] dark:text-neutral-200 dark:hover:border-neutral-600">
          <input
            type="checkbox"
            className="h-5 w-5 rounded border-neutral-300 accent-[#E60000]"
            checked={Boolean(fields.vk)}
            onChange={(e) => onChangeField('vk', e.target.checked)}
          />
          <span>Consultant</span>
        </label>
      </div>

      <MediaDropzone
        bucketId="visits"
        files={media.visits || []}
        onAddFiles={onAddMedia}
        onRemoveFile={onRemoveMedia}
      />
    </SectionPanel>
  );
}
