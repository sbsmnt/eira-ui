"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { useFieldControlProps, useShakeOnInvalid } from "@/components/ui/field";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Pick files by dropping them on a zone or browsing for them, then see them listed.
 *
 *   <FileUpload value={files} onValueChange={setFiles} accept="image/*" maxSize={5_000_000}>
 *     <FileUploadDropzone />
 *     <FileUploadList />
 *   </FileUpload>
 *
 * The zone lifts and its icon rises while files are dragged over it. Files that don't
 * match `accept`, are bigger than `maxSize` or go past `maxFiles` are turned away: the zone
 * shakes and `onReject` says which and why. Listed files slide in and collapse away when
 * removed; pass `progress` to the list to show an upload bar on each. With `name`, a real
 * file input carries the files when a plain form is submitted.
 */

type FileRejection = {
  file: File;
  reason: "type" | "size" | "count";
};

type FileUploadState = {
  files: File[];
  add: (incoming: File[]) => void;
  remove: (file: File) => void;
  open: () => void;
  input: React.RefObject<HTMLInputElement | null>;
  accept?: string;
  multiple: boolean;
  disabled: boolean;
  maxSize?: number;
  rejectedAt: number;
};

const FileUploadContext = React.createContext<FileUploadState | null>(null);

function useFileUpload(part: string) {
  const state = React.useContext(FileUploadContext);
  if (!state) throw new Error(`<${part}> must be inside <FileUpload>.`);
  return state;
}

/** Whether a file matches an `accept` string like "image/*,.pdf". */
function accepts(file: File, accept?: string) {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .some((rule) => {
      if (rule.startsWith(".")) return name.endsWith(rule);
      if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
      return type === rule;
    });
}

/** "2.4 MB", "820 KB", "512 B". */
function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const shown = value < 10 ? value.toFixed(1).replace(/\.0$/, "") : Math.round(value);
  return `${shown} ${units[unit]}`;
}

type FileUploadProps = Omit<React.ComponentProps<"div">, "defaultValue"> & {
  value?: File[];
  defaultValue?: File[];
  onValueChange?: (files: File[]) => void;
  /** Called with the files that were turned away, and why. */
  onReject?: (rejections: FileRejection[]) => void;
  /** File types to allow, as for an input: "image/*", ".pdf,.docx"… */
  accept?: string;
  /** Largest file allowed, in bytes. */
  maxSize?: number;
  /** Most files allowed. Defaults to 1 unless `multiple`. */
  maxFiles?: number;
  multiple?: boolean;
  disabled?: boolean;
  /** Submit the files with a plain form under this name. */
  name?: string;
};

function FileUpload({
  value: valueProp,
  defaultValue = [],
  onValueChange,
  onReject,
  accept,
  maxSize,
  multiple = false,
  maxFiles = multiple ? Number.POSITIVE_INFINITY : 1,
  disabled = false,
  name,
  className,
  children,
  ...props
}: FileUploadProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const files = valueProp ?? uncontrolled;
  const input = React.useRef<HTMLInputElement>(null);
  const [rejectedAt, setRejectedAt] = React.useState(0);

  const commit = (next: File[]) => {
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
  };

  const add = (incoming: File[]) => {
    const rejections: FileRejection[] = [];
    // A single-file upload replaces its file rather than refusing the new one.
    const next = multiple ? [...files] : [];
    for (const file of incoming) {
      if (!accepts(file, accept)) rejections.push({ file, reason: "type" });
      else if (maxSize != null && file.size > maxSize) rejections.push({ file, reason: "size" });
      else if (next.length >= maxFiles) rejections.push({ file, reason: "count" });
      else if (!next.some((f) => f.name === file.name && f.size === file.size)) next.push(file);
    }
    if (rejections.length) {
      setRejectedAt(Date.now());
      onReject?.(rejections);
    }
    if (next.length !== files.length || next.some((f, i) => f !== files[i])) commit(next);
  };

  // Keep the real input's file list in step, so a plain form submits what's shown.
  React.useEffect(() => {
    const node = input.current;
    if (!node || !name || typeof DataTransfer === "undefined") return;
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(file);
    node.files = transfer.files;
  }, [files, name]);

  const state: FileUploadState = {
    files,
    add,
    remove: (file) => commit(files.filter((f) => f !== file)),
    open: () => input.current?.click(),
    input,
    accept,
    multiple,
    disabled,
    maxSize,
    rejectedAt,
  };

  return (
    <FileUploadContext.Provider value={state}>
      <div data-slot="file-upload" className={cn("grid gap-3", className)} {...props}>
        <input
          ref={input}
          type="file"
          name={name}
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          onChange={(event) => {
            add(Array.from(event.target.files ?? []));
            // Let the same file be picked again after it's removed.
            if (!name) event.target.value = "";
          }}
        />
        {children}
      </div>
    </FileUploadContext.Provider>
  );
}

type FileUploadDropzoneProps = Omit<React.ComponentProps<"button">, "children"> & {
  /** Replace the default icon and text. Use inline content, as it sits in a button. */
  children?: React.ReactNode;
};

function FileUploadDropzone({ className, children, ...props }: FileUploadDropzoneProps) {
  const upload = useFileUpload("FileUploadDropzone");
  const controlProps = useFieldControlProps({ disabled: upload.disabled, ...props });
  const [dragging, setDragging] = React.useState(false);
  const depth = React.useRef(0);
  const reduced = useReducedMotion();

  // Shake when files are turned away, or when the Field turns invalid.
  const invalid = controlProps["aria-invalid"] === true || controlProps["aria-invalid"] === "true";
  const [lastReject, setLastReject] = React.useState(0);
  const shakeKey = invalid || upload.rejectedAt !== lastReject;
  const shake = useShakeOnInvalid<HTMLButtonElement>(shakeKey);
  React.useEffect(() => {
    if (upload.rejectedAt === lastReject) return;
    // Clear the flag after the shake so the next rejection can shake again.
    const timer = setTimeout(() => setLastReject(upload.rejectedAt), 400);
    return () => clearTimeout(timer);
  }, [upload.rejectedAt, lastReject]);

  const disabled = controlProps.disabled;

  return (
    <button
      ref={shake}
      type="button"
      data-slot="file-upload-dropzone"
      data-dragging={dragging || undefined}
      data-disabled={disabled || undefined}
      onClick={() => upload.open()}
      onDragEnter={(event) => {
        event.preventDefault();
        if (disabled) return;
        depth.current += 1;
        setDragging(true);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) event.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        depth.current = 0;
        setDragging(false);
        if (!disabled) upload.add(Array.from(event.dataTransfer.files));
      }}
      className={cn(
        "group/dropzone relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input bg-surface px-6 py-8 text-center text-sm outline-none",
        "[transition:border-color_var(--duration-fast),background-color_var(--duration-fast),box-shadow_var(--duration-base),scale_var(--duration-slow)_var(--ease-spring)]",
        "hover:border-ring/60 hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25",
        "data-dragging:scale-[1.015] data-dragging:border-ring data-dragging:bg-primary/5 data-dragging:shadow-lg data-dragging:shadow-primary/10",
        "aria-invalid:border-destructive",
        "disabled:pointer-events-none disabled:opacity-60",
        className,
      )}
      {...controlProps}
    >
      {children ?? (
        <>
          <motion.span
            aria-hidden="true"
            animate={dragging && !reduced ? { y: -4, scale: 1.08 } : { y: 0, scale: 1 }}
            transition={spring.bouncy}
            className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors duration-(--duration-fast) group-data-dragging/dropzone:bg-primary group-data-dragging/dropzone:text-primary-foreground"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
            >
              <path d="M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5" />
              <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
            </svg>
          </motion.span>
          <span className="font-medium">
            {dragging ? (
              "Drop to add"
            ) : (
              <>
                {upload.multiple ? "Drop files here" : "Drop a file here"}
                <span className="font-normal text-muted-foreground"> or </span>
                <span className="text-primary underline-offset-4 group-hover/dropzone:underline">
                  browse
                </span>
              </>
            )}
          </span>
          {(upload.accept || upload.maxSize) && (
            <span className="text-xs text-muted-foreground">
              {[
                upload.accept?.split(",").join(", "),
                upload.maxSize && `up to ${formatBytes(upload.maxSize)}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          )}
        </>
      )}
    </button>
  );
}

type FileUploadListProps = Omit<React.ComponentProps<"ul">, "children"> & {
  /** Upload progress for a file, 0–100; undefined shows no bar. */
  progress?: (file: File) => number | undefined;
};

function FileUploadList({ className, progress, ...props }: FileUploadListProps) {
  const upload = useFileUpload("FileUploadList");
  return (
    <ul
      data-slot="file-upload-list"
      aria-label="Chosen files"
      className={cn("grid", upload.files.length === 0 && "hidden", className)}
      {...props}
    >
      <AnimatePresence initial={false}>
        {upload.files.map((file) => (
          <FileRow
            key={`${file.name}-${file.size}-${file.lastModified}`}
            file={file}
            percent={progress?.(file)}
            onRemove={() => upload.remove(file)}
            disabled={upload.disabled}
          />
        ))}
      </AnimatePresence>
    </ul>
  );
}

function FileRow({
  file,
  percent,
  onRemove,
  disabled,
}: {
  file: File;
  percent?: number;
  onRemove: () => void;
  disabled: boolean;
}) {
  const preview = useObjectUrl(file.type.startsWith("image/") ? file : undefined);
  const done = percent != null && percent >= 100;
  return (
    <motion.li
      layout
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0, transition: { duration: duration.base, ease: ease.smooth } }}
      transition={spring.smooth}
      className="overflow-hidden"
    >
      <div className="mb-2 flex items-center gap-3 rounded-lg border bg-surface p-2 pr-1.5">
        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground">
          {preview ? (
            // biome-ignore lint/performance/noImgElement: a local blob preview; there's nothing for an image optimiser to do
            <img src={preview} alt="" className="size-full object-cover" />
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
            >
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
              <path d="M14 3v5h5" />
            </svg>
          )}
        </span>
        <div className="grid min-w-0 flex-1 gap-1">
          <p className="truncate text-sm font-medium">{file.name}</p>
          {percent != null && !done ? (
            <div
              role="progressbar"
              aria-label={`Uploading ${file.name}`}
              aria-valuenow={Math.round(percent)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1.5 overflow-hidden rounded-full bg-muted"
            >
              <motion.div
                className="h-full rounded-full bg-primary"
                initial={false}
                animate={{ width: `${percent}%` }}
                transition={{ duration: duration.base, ease: ease.smooth }}
              />
            </div>
          ) : (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              {formatBytes(file.size)}
              {done && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={spring.bouncy}
                  className="font-medium text-primary"
                >
                  · Uploaded
                </motion.span>
              )}
            </p>
          )}
        </div>
        <button
          type="button"
          aria-label={`Remove ${file.name}`}
          disabled={disabled}
          onClick={onRemove}
          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            className="size-4"
          >
            <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
          </svg>
        </button>
      </div>
    </motion.li>
  );
}

/** A temporary URL for previewing a file, revoked when it's no longer shown. */
function useObjectUrl(file?: File) {
  const [url, setUrl] = React.useState<string>();
  React.useEffect(() => {
    if (!file || typeof URL.createObjectURL !== "function") return;
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}

export {
  type FileRejection,
  FileUpload,
  FileUploadDropzone,
  type FileUploadDropzoneProps,
  FileUploadList,
  type FileUploadListProps,
  type FileUploadProps,
  formatBytes,
};
