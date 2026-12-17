"use client";

import { Button } from "@eira/ui/components/button";
import { type CropArea, cropImage, ImageCropper } from "@eira/ui/components/image-cropper";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

/** A picture's own size, for drawing previews from a crop area with CSS. */
function useNaturalSize(src: string) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    const image = new Image();
    image.onload = () => setSize({ width: image.naturalWidth, height: image.naturalHeight });
    image.src = src;
  }, [src]);
  return size;
}

/** Shows the cropped area at a size, by scaling and moving the whole picture behind it. */
function Preview({
  src,
  area,
  natural,
  size,
}: {
  src: string;
  area: CropArea | null;
  natural: { width: number; height: number } | null;
  size: number;
}) {
  const ratio = area ? size / area.width : 0;
  return (
    <span
      className="block shrink-0 overflow-hidden rounded-full border bg-muted"
      style={{
        width: size,
        height: size,
        backgroundImage: area && natural ? `url(${src})` : undefined,
        backgroundSize:
          area && natural ? `${natural.width * ratio}px ${natural.height * ratio}px` : undefined,
        backgroundPosition: area ? `${-area.x * ratio}px ${-area.y * ratio}px` : undefined,
      }}
    />
  );
}

function Avatar() {
  const [file, setFile] = useState<File | null>(null);
  const [area, setArea] = useState<CropArea | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("/gallery/meadow.svg");
  const natural = useNaturalSize(url);
  useEffect(() => {
    if (!file) {
      setUrl("/gallery/meadow.svg");
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);

  return (
    <div className="flex w-full max-w-2xl flex-wrap items-start gap-8">
      <ImageCropper
        src={url}
        aspect={1}
        shape="round"
        onCropChange={setArea}
        label="Crop your profile picture"
        className="min-w-64 flex-1"
      />
      <div className="grid gap-4">
        <p className="text-sm font-medium">Preview</p>
        <div className="flex items-end gap-3">
          {[96, 48, 32].map((size) => (
            <Preview key={size} src={url} area={area} natural={natural} size={size} />
          ))}
        </div>
        <input
          ref={picker}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            const next = event.target.files?.[0];
            if (next) setFile(next);
          }}
        />
        <Button variant="outline" size="sm" onClick={() => picker.current?.click()}>
          Choose a photo
        </Button>
      </div>
    </div>
  );
}

function Cover() {
  const [area, setArea] = useState<CropArea | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result);
    },
    [result],
  );

  return (
    <div className="grid w-full max-w-xl gap-4">
      <ImageCropper
        src="/gallery/harbour.svg"
        aspect={16 / 9}
        onCropChange={setArea}
        label="Crop the cover"
      />
      <div className="flex items-center gap-3">
        <Button
          size="sm"
          loading={busy}
          disabled={!area}
          onClick={async () => {
            if (!area) return;
            setBusy(true);
            const blob = await cropImage("/gallery/harbour.svg", area, {
              width: 1280,
              height: 720,
              type: "image/jpeg",
              quality: 0.9,
            });
            setResult(URL.createObjectURL(blob));
            setBusy(false);
          }}
        >
          Crop
        </Button>
        {area && (
          <span className="font-mono text-xs text-muted-foreground">
            {area.width} × {area.height} at {area.x}, {area.y}
          </span>
        )}
      </div>
      <AnimatePresence>
        {result && (
          <motion.figure
            key={result}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="grid gap-2"
          >
            {/* biome-ignore lint/performance/noImgElement: a local blob from cropImage */}
            <img src={result} alt="The cropped cover" className="w-full rounded-lg border" />
            <figcaption className="text-xs text-muted-foreground">
              cropImage's result: a 1280 × 720 JPEG, ready to upload.
            </figcaption>
          </motion.figure>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ImageCropperShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Profile picture"
        description="A round frame for avatars. Drag the picture, scroll or pinch to zoom, and drag past an edge to feel it spring back. The previews follow from onCropChange; Choose a photo loads one of your own, which never leaves your browser."
      >
        <Avatar />
      </Demo>
      <Demo
        title="Cover image"
        description="A 16:9 frame. cropImage draws the area at the size you ask for, as a Blob to upload."
      >
        <Cover />
      </Demo>
      <Demo
        title="Without controls"
        description="controls={false} leaves just the picture, for tight spaces; it still zooms with the wheel, a pinch, or + and −."
      >
        <ImageCropper
          src="/gallery/pines.svg"
          aspect={4 / 5}
          controls={false}
          className="w-full max-w-sm"
          label="Crop the poster"
        />
      </Demo>
    </div>
  );
}
