import type { SiteFields } from '../types/acceptance';
import { SectionPanel, inputClass, labelClass, monoInputClass } from './FormPrimitives';
import { MediaDropzone } from './MediaDropzone';

interface SectionProps {
  fields: SiteFields;
  mediaFiles: File[];
  onChangeField: <K extends keyof SiteFields>(key: K, value: SiteFields[K]) => void;
  onAddMedia: (bucketId: string, files: File[]) => void;
  onRemoveMedia: (bucketId: string, index: number) => void;
}

export function TowerSection({
  fields,
  mediaFiles,
  onChangeField,
  onAddMedia,
  onRemoveMedia,
}: SectionProps) {
  return (
    <SectionPanel
      id="section-tower"
      index="02"
      title="Tower"
      subtitle="Structure type, height, and manufacturer"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className={labelClass}>
          Tower type
          <input
            type="text"
            list="tower-type-presets"
            placeholder="Angular, Monopole…"
            className={inputClass}
            value={fields.tt}
            onChange={(e) => onChangeField('tt', e.target.value)}
          />
          <datalist id="tower-type-presets">
            <option value="Angular" />
            <option value="Tubular" />
            <option value="Monopole" />
            <option value="Guyed mast" />
            <option value="Rooftop pole" />
          </datalist>
        </label>

        <label className={labelClass}>
          Height (m)
          <input
            type="number"
            inputMode="decimal"
            step="any"
            placeholder="0.0"
            className={monoInputClass}
            value={fields.th}
            onChange={(e) => onChangeField('th', e.target.value)}
          />
        </label>

        <label className={labelClass}>
          Manufacturer
          <input
            type="text"
            placeholder="Vendor name"
            className={inputClass}
            value={fields.tm}
            onChange={(e) => onChangeField('tm', e.target.value)}
          />
        </label>
      </div>

      <MediaDropzone
        bucketId="tower"
        files={mediaFiles}
        onAddFiles={onAddMedia}
        onRemoveFile={onRemoveMedia}
      />
    </SectionPanel>
  );
}

export function LayoutSection({
  fields,
  mediaFiles,
  onChangeField,
  onAddMedia,
  onRemoveMedia,
}: SectionProps) {
  return (
    <SectionPanel
      id="section-layout"
      index="03"
      title="Layout"
      subtitle="Site layout notes and as-built drawings"
    >
      <label className={labelClass}>
        Layout notes
        <textarea
          rows={3}
          placeholder="Describe cabinet placement, cable routing, or deviations…"
          className={`${inputClass} min-h-[88px] resize-y`}
          value={fields.lay}
          onChange={(e) => onChangeField('lay', e.target.value)}
        />
      </label>

      <MediaDropzone
        bucketId="lay"
        files={mediaFiles}
        acceptLayout
        onAddFiles={onAddMedia}
        onRemoveFile={onRemoveMedia}
      />
    </SectionPanel>
  );
}

export function PowerSection({
  fields,
  mediaFiles,
  onChangeField,
  onAddMedia,
  onRemoveMedia,
}: SectionProps) {
  return (
    <SectionPanel
      id="section-power"
      index="05"
      title="Power"
      subtitle="Primary power feed classification"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          Power type
          <select
            className={inputClass}
            value={fields.pt}
            onChange={(e) => onChangeField('pt', e.target.value)}
          >
            <option value="">Select</option>
            <option value="ممارسة">ممارسة</option>
            <option value="Meter">Meter</option>
            <option value="Generator">Generator</option>
            <option value="Other">Other</option>
          </select>
        </label>

        {fields.pt === 'Other' && (
          <label className={labelClass}>
            Other power type
            <input
              type="text"
              placeholder="Specify power source"
              className={inputClass}
              value={fields.po}
              onChange={(e) => onChangeField('po', e.target.value)}
            />
          </label>
        )}
      </div>

      <MediaDropzone
        bucketId="ptype"
        files={mediaFiles}
        onAddFiles={onAddMedia}
        onRemoveFile={onRemoveMedia}
      />
    </SectionPanel>
  );
}
