import { AlertCircle, CheckCircle2, CircleDashed, MinusCircle } from 'lucide-react';
import type { CheckResult, MediaMap, SiteFields } from '../types/acceptance';
import {
  CHECK_ITEMS,
  LIMITS,
  PHASE_LABELS,
  evaluateCheckStatus,
  formatLimit,
  summarizeChecks,
} from '../utils/acceptanceRules';
import { SectionPanel, labelClass, monoInputClass } from './FormPrimitives';
import { MediaDropzone } from './MediaDropzone';

interface ChecksSectionProps {
  fields: SiteFields;
  media: MediaMap;
  onChangeField: <K extends keyof SiteFields>(key: K, value: SiteFields[K]) => void;
  onAddMedia: (bucketId: string, files: File[]) => void;
  onRemoveMedia: (bucketId: string, index: number) => void;
}

function StatusReadout({ status }: { status: CheckResult }) {
  if (status === 'pass') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#137A3A] dark:text-[#4ADE80]">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Pass</span>
      </span>
    );
  }
  if (status === 'fail') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C0201B] dark:text-[#FF7168]">
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Fail</span>
      </span>
    );
  }
  if (status === 'na') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 dark:text-neutral-400">
        <MinusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>N/A</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 dark:text-neutral-400">
      <CircleDashed className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Pending</span>
    </span>
  );
}

export function ChecksSection({
  fields,
  media,
  onChangeField,
  onAddMedia,
  onRemoveMedia,
}: ChecksSectionProps) {
  const summary = summarizeChecks(fields);

  return (
    <SectionPanel
      id="section-checks"
      index="06"
      title="Acceptance checks"
      subtitle="Readings outside acceptance limits fail automatically"
      aside={
        <span
          className={`font-mono-num text-xs font-semibold ${
            summary.tone === 'fail'
              ? 'text-[#C0201B] dark:text-[#FF7168]'
              : summary.tone === 'pass'
                ? 'text-[#137A3A] dark:text-[#4ADE80]'
                : 'text-neutral-600 dark:text-neutral-400'
          }`}
        >
          {summary.label}
        </span>
      }
    >
      <div className="divide-y divide-neutral-200/80 dark:divide-neutral-800">
        {CHECK_ITEMS.map((check, idx) => {
          const status = evaluateCheckStatus(check, fields);
          const limitNote = check.limit
            ? `Limit: ${formatLimit(check.limit)} ${check.unit}${
                check.isThreePhase
                  ? ` phase to earth, ${formatLimit(LIMITS.vv)} V phase to phase`
                  : ''
              }`
            : undefined;

          return (
            <div
              key={check.id}
              className={idx === 0 ? 'pb-6' : 'py-6'}
              data-testid={`check-item-${check.id}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-semibold text-neutral-900 dark:text-neutral-100">
                    {check.title}
                  </h3>
                  {limitNote && (
                    <p className="font-mono-num mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                      {limitNote}
                    </p>
                  )}
                </div>
                <StatusReadout status={status} />
              </div>

              <div className="mt-3">
                {check.isThreePhase ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {[1, 2, 3, 4, 5, 6].map((phaseIdx) => {
                      const key = `pow${phaseIdx}` as keyof SiteFields;
                      return (
                        <label key={key} className={labelClass}>
                          <span className="font-mono-num">{PHASE_LABELS[phaseIdx - 1]} (V)</span>
                          <input
                            type="number"
                            inputMode="decimal"
                            step="any"
                            placeholder="V"
                            className={monoInputClass}
                            value={String(fields[key] ?? '')}
                            onChange={(e) => onChangeField(key, e.target.value)}
                          />
                        </label>
                      );
                    })}
                  </div>
                ) : check.unit ? (
                  <div className="relative max-w-xs">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      placeholder={check.unit}
                      aria-label={check.title}
                      className={`${monoInputClass} pr-10`}
                      value={String(fields[check.id] ?? '')}
                      onChange={(e) => onChangeField(check.id, e.target.value)}
                    />
                    <span className="font-mono-num pointer-events-none absolute right-3 top-1/2 mt-0.5 -translate-y-1/2 text-xs font-medium text-neutral-400">
                      {check.unit}
                    </span>
                  </div>
                ) : (
                  <div
                    role="radiogroup"
                    aria-label={check.title}
                    className="grid max-w-md grid-cols-3 gap-1.5 rounded-lg bg-neutral-100 p-1 dark:bg-[#131519]"
                  >
                    {(
                      [
                        ['pass', 'Pass'],
                        ['fail', 'Fail'],
                        ['na', 'N/A'],
                      ] as const
                    ).map(([optVal, optLabel]) => {
                      const active = fields[check.id] === optVal;
                      const activeClass =
                        optVal === 'pass'
                          ? 'bg-[#137A3A] text-white'
                          : optVal === 'fail'
                            ? 'bg-[#C0201B] text-white'
                            : 'bg-neutral-600 text-white dark:bg-neutral-700';
                      return (
                        <button
                          key={optVal}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() =>
                            onChangeField(check.id, active ? '' : optVal)
                          }
                          className={`min-h-[40px] rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-white ${
                            active
                              ? activeClass
                              : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
                          }`}
                        >
                          {optLabel}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <MediaDropzone
                bucketId={check.id}
                files={media[check.id] || []}
                onAddFiles={onAddMedia}
                onRemoveFile={onRemoveMedia}
              />
            </div>
          );
        })}
      </div>
    </SectionPanel>
  );
}
