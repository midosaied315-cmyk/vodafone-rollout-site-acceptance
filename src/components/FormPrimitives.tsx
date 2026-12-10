import type { ReactNode } from 'react';

export const inputClass =
  'mt-1.5 w-full min-h-[44px] rounded-lg border border-neutral-200 bg-[#F9F9F8] px-3 py-2 text-[15px] text-neutral-900 placeholder:text-neutral-400 transition-colors focus:border-[#E60000] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E60000]/15 dark:border-neutral-700/80 dark:bg-[#131519] dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-[#FF3B3B] dark:focus:bg-[#181A20] dark:focus:ring-[#FF3B3B]/20';

export const monoInputClass = `${inputClass} font-mono-num`;

export const labelClass =
  'block text-xs font-medium tracking-wide text-neutral-600 dark:text-neutral-400';

export const secondaryButtonClass =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-800 transition-colors hover:border-neutral-300 hover:bg-neutral-50 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 whitespace-nowrap shrink-0 dark:border-neutral-700 dark:bg-[#1E2026] dark:text-neutral-100 dark:hover:border-neutral-600 dark:hover:bg-[#252830] dark:focus-visible:outline-white';

export const primaryButtonClass =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#E60000] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#CC0000] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E60000] whitespace-nowrap shrink-0 dark:bg-[#E60000] dark:hover:bg-[#F51D1D]';

interface SectionPanelProps {
  id: string;
  index: string;
  title: string;
  subtitle?: string;
  aside?: ReactNode;
  children: ReactNode;
}

export function SectionPanel({
  id,
  index,
  title,
  subtitle,
  aside,
  children,
}: SectionPanelProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="scroll-mt-20 rounded-xl border border-neutral-200/90 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-[#191B20]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-neutral-100 dark:border-neutral-800/80">
        <div>
          <h2
            id={`${id}-heading`}
            className="text-lg font-semibold tracking-[-0.01em] text-neutral-950 dark:text-neutral-50"
          >
            <span className="font-mono-num mr-2 text-sm font-medium text-neutral-400 dark:text-neutral-500">
              {index}.{' '}
            </span>
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{subtitle}</p>
          )}
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </div>
      <div className="pt-4">{children}</div>
    </section>
  );
}
