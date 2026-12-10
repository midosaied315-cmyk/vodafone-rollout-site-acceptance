import { useState } from 'react';
import { LocateFixed } from 'lucide-react';
import type { SiteFields } from '../types/acceptance';
import {
  SectionPanel,
  inputClass,
  labelClass,
  monoInputClass,
  secondaryButtonClass,
} from './FormPrimitives';
import { MediaDropzone } from './MediaDropzone';

interface SiteSectionProps {
  fields: SiteFields;
  mediaFiles: File[];
  onChangeField: <K extends keyof SiteFields>(key: K, value: SiteFields[K]) => void;
  onAddMedia: (bucketId: string, files: File[]) => void;
  onRemoveMedia: (bucketId: string, index: number) => void;
  onNotify: (msg: string) => void;
}

export function SiteSection({
  fields,
  mediaFiles,
  onChangeField,
  onAddMedia,
  onRemoveMedia,
  onNotify,
}: SiteSectionProps) {
  const [locating, setLocating] = useState(false);

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      onNotify('Location unavailable here. Type N and E instead.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChangeField('lat', pos.coords.latitude.toFixed(6));
        onChangeField('lng', pos.coords.longitude.toFixed(6));
        setLocating(false);
        onNotify('GPS coordinates captured');
      },
      () => {
        setLocating(false);
        onNotify('Location unavailable here. Type N and E instead.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <SectionPanel
      id="section-site"
      index="01"
      title="Site details"
      subtitle="Rollout identification, contractor contact, and GPS coordinates"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          Site number (رقم الموقع)
          <input
            type="text"
            autoComplete="off"
            placeholder="e.g. CAI-4021"
            className={monoInputClass}
            value={fields.site}
            onChange={(e) => onChangeField('site', e.target.value)}
          />
        </label>

        <label className={labelClass}>
          Package (باكدج)
          <input
            type="text"
            autoComplete="off"
            placeholder="e.g. P12"
            className={inputClass}
            value={fields.pk}
            onChange={(e) => onChangeField('pk', e.target.value)}
          />
        </label>

        <label className={labelClass}>
          Site type
          <select
            className={inputClass}
            value={fields.type}
            onChange={(e) => onChangeField('type', e.target.value)}
          >
            <option value="">Select</option>
            <option value="Rooftop">Rooftop</option>
            <option value="Greenfield">Greenfield</option>
            <option value="Palm">Palm</option>
          </select>
        </label>

        <div className="flex items-end">
          <label className="flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-lg border border-neutral-200 bg-[#F9F9F8] px-3.5 py-2 text-sm font-medium text-neutral-800 transition-colors hover:border-neutral-300 dark:border-neutral-700/80 dark:bg-[#131519] dark:text-neutral-200 dark:hover:border-neutral-600">
            <input
              type="checkbox"
              className="h-5 w-5 rounded border-neutral-300 accent-[#E60000]"
              checked={Boolean(fields.shared)}
              onChange={(e) => onChangeField('shared', e.target.checked)}
            />
            <span>Shared site</span>
          </label>
        </div>

        <label className={labelClass}>
          Date
          <input
            type="date"
            className={monoInputClass}
            value={fields.date}
            onChange={(e) => onChangeField('date', e.target.value)}
          />
        </label>

        <label className={labelClass}>
          Evaluator (التقييم)
          <input
            type="text"
            placeholder="Engineer name"
            className={inputClass}
            value={fields.ev}
            onChange={(e) => onChangeField('ev', e.target.value)}
          />
        </label>

        <label className={labelClass}>
          Contractor
          <input
            type="text"
            placeholder="Company or team"
            className={inputClass}
            value={fields.con}
            onChange={(e) => onChangeField('con', e.target.value)}
          />
        </label>

        <label className={labelClass}>
          Contractor phone
          <input
            type="tel"
            inputMode="tel"
            placeholder="+20 10..."
            className={monoInputClass}
            value={fields.ph}
            onChange={(e) => onChangeField('ph', e.target.value)}
          />
        </label>
      </div>

      <div className="mt-5 border-t border-neutral-100 pt-4 dark:border-neutral-800/80">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className={labelClass}>
            N (latitude)
            <input
              type="text"
              inputMode="decimal"
              placeholder="30.044400"
              className={monoInputClass}
              value={fields.lat}
              onChange={(e) => onChangeField('lat', e.target.value)}
            />
          </label>

          <label className={labelClass}>
            E (longitude)
            <input
              type="text"
              inputMode="decimal"
              placeholder="31.235700"
              className={monoInputClass}
              value={fields.lng}
              onChange={(e) => onChangeField('lng', e.target.value)}
            />
          </label>

          <button
            type="button"
            onClick={handleUseLocation}
            disabled={locating}
            className={secondaryButtonClass}
          >
            <LocateFixed className="h-4 w-4 text-[#E60000]" aria-hidden="true" />
            <span>{locating ? 'Locating…' : 'Use my location'}</span>
          </button>
        </div>
      </div>

      <MediaDropzone
        bucketId="site"
        files={mediaFiles}
        onAddFiles={onAddMedia}
        onRemoveFile={onRemoveMedia}
      />
    </SectionPanel>
  );
}
