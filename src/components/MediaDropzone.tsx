import { useEffect, useMemo } from 'react';
import { FileText, ImagePlus, Video, X } from 'lucide-react';

interface MediaDropzoneProps {
  bucketId: string;
  files: File[];
  acceptLayout?: boolean;
  label?: string;
  onAddFiles: (bucketId: string, added: File[]) => void;
  onRemoveFile: (bucketId: string, index: number) => void;
}

export function MediaDropzone({
  bucketId,
  files,
  acceptLayout = false,
  label,
  onAddFiles,
  onRemoveFile,
}: MediaDropzoneProps) {
  const previews = useMemo(
    () =>
      files.map((file) => ({
        file,
        isImage: /^image\//.test(file.type),
        isVideo: /^video\//.test(file.type),
        url: /^image\/|^video\//.test(file.type) ? URL.createObjectURL(file) : '',
      })),
    [files],
  );

  useEffect(() => {
    return () => {
      previews.forEach((p) => {
        if (p.url) URL.revokeObjectURL(p.url);
      });
    };
  }, [previews]);

  const inputId = `media-upload-${bucketId}`;
  const triggerLabel = label || (acceptLayout ? 'Add layout files (PDF or images)' : 'Add photos or videos');

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-3">
        <label
          htmlFor={inputId}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-dashed border-neutral-300 bg-neutral-50/70 px-4 py-2 text-sm font-medium text-neutral-700 transition-colors hover:border-[#E60000]/60 hover:bg-[#E60000]/[0.03] hover:text-neutral-950 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-neutral-900 dark:border-neutral-700 dark:bg-neutral-800/40 dark:text-neutral-200 dark:hover:border-[#E60000]/70 dark:hover:bg-[#E60000]/10 dark:hover:text-white dark:focus-within:outline-white"
        >
          <ImagePlus className="h-4 w-4 shrink-0 text-[#E60000]" aria-hidden="true" />
          <span className="whitespace-nowrap">{triggerLabel}</span>
          <input
            id={inputId}
            type="file"
            className="sr-only"
            accept={acceptLayout ? 'image/*,application/pdf' : 'image/*,video/*'}
            multiple
            onChange={(e) => {
              const selected = e.target.files ? Array.from(e.target.files) : [];
              if (selected.length > 0) {
                onAddFiles(bucketId, selected);
              }
              e.target.value = '';
            }}
          />
        </label>

        {files.length > 0 && (
          <span className="font-mono-num text-xs text-neutral-500 dark:text-neutral-400">
            {files.length} {files.length === 1 ? 'file' : 'files'} attached
          </span>
        )}
      </div>

      {previews.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2.5">
          {previews.map((item, idx) => (
            <div
              key={`${item.file.name}-${item.file.size}-${idx}`}
              className="group relative h-20 w-20 overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800"
            >
              {item.isImage ? (
                <img
                  src={item.url}
                  alt={item.file.name}
                  className="h-full w-full object-cover"
                />
              ) : item.isVideo ? (
                <div className="relative h-full w-full">
                  <video
                    src={item.url}
                    muted
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                  <span className="pointer-events-none absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded bg-black/70 px-1 py-0.5 text-[10px] font-medium text-white">
                    <Video className="h-2.5 w-2.5" aria-hidden="true" />
                    Video
                  </span>
                </div>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-1.5 text-center">
                  <FileText className="h-5 w-5 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
                  <span className="line-clamp-2 break-all text-[10px] leading-tight text-neutral-600 dark:text-neutral-300">
                    {item.file.name}
                  </span>
                </div>
              )}

              <button
                type="button"
                aria-label={`Remove ${item.file.name}`}
                onClick={() => onRemoveFile(bucketId, idx)}
                className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-neutral-950/75 text-white transition-colors hover:bg-[#E60000] focus-visible:outline-2 focus-visible:outline-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
