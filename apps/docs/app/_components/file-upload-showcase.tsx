"use client";

import {
  type FileRejection,
  FileUpload,
  FileUploadDropzone,
  FileUploadList,
  formatBytes,
} from "@eira/ui/components/file-upload";
import { toast } from "@eira/ui/components/toast";
import { useEffect, useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

const reasons: Record<FileRejection["reason"], string> = {
  type: "isn't an image or PDF",
  size: `is over ${formatBytes(4 * 1024 * 1024)}`,
  count: "is one too many (4 at most)",
};

/** Pretends to upload each new file, so the list can show its progress bars. */
function useFakeUploads(files: File[]) {
  const [progress, setProgress] = useState(() => new Map<File, number>());
  const started = useRef(new Set<File>());
  useEffect(() => {
    const timers: ReturnType<typeof setInterval>[] = [];
    for (const file of files) {
      if (started.current.has(file)) continue;
      started.current.add(file);
      let percent = 0;
      const timer = setInterval(() => {
        percent = Math.min(100, percent + 8 + Math.random() * 18);
        setProgress((current) => new Map(current).set(file, percent));
        if (percent >= 100) clearInterval(timer);
      }, 220);
      timers.push(timer);
    }
    return () => {
      for (const timer of timers) clearInterval(timer);
    };
  }, [files]);
  return (file: File) => progress.get(file) ?? 0;
}

function Attachments() {
  const [files, setFiles] = useState<File[]>([]);
  const progress = useFakeUploads(files);
  return (
    <FileUpload
      value={files}
      onValueChange={setFiles}
      multiple
      maxFiles={4}
      accept="image/*,.pdf"
      maxSize={4 * 1024 * 1024}
      onReject={(rejections) => {
        for (const { file, reason } of rejections) {
          toast.error(`${file.name} ${reasons[reason]}`);
        }
      }}
      className="w-full"
    >
      <FileUploadDropzone />
      <FileUploadList progress={progress} />
    </FileUpload>
  );
}

export function FileUploadShowcase() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Demo
        title="Attachments"
        description="Drag files over the zone to see it lift, or click to browse. Wrong types, big files and the fifth file are turned away with a shake. This demo fakes the upload to show progress; nothing leaves your browser."
        wide
      >
        <Attachments />
      </Demo>
      <Demo
        title="Single file"
        description="Without multiple, a new file replaces the old one. Images get a thumbnail."
      >
        <FileUpload accept="image/*" className="w-full">
          <FileUploadDropzone className="py-6" />
          <FileUploadList />
        </FileUpload>
      </Demo>
      <Demo title="Disabled" description="The zone fades and ignores drops and clicks.">
        <FileUpload disabled className="w-full">
          <FileUploadDropzone className="py-6" />
        </FileUpload>
      </Demo>
    </div>
  );
}
