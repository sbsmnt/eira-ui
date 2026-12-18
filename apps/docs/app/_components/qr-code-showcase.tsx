"use client";

import { Button } from "@eira/ui/components/button";
import { Field, FieldLabel } from "@eira/ui/components/field";
import { Input } from "@eira/ui/components/input";
import { QRCode, type QRVariant, saveQRCode } from "@eira/ui/components/qr-code";
import { Coffee } from "lucide-react";
import { useDeferredValue, useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

function LinkToCode() {
  const [link, setLink] = useState("https://eira.example/menu");
  const value = useDeferredValue(link);
  const code = useRef<HTMLDivElement>(null);
  const save = (format: "png" | "svg") => {
    const svg = code.current?.querySelector("svg");
    if (svg) void saveQRCode(svg, { filename: "menu", format });
  };
  return (
    <div className="flex flex-wrap items-center justify-center gap-8">
      <div ref={code} className="rounded-xl border shadow-sm">
        <QRCode value={value || " "} variant="rounded" className="size-52 rounded-xl" />
      </div>
      <div className="grid w-64 gap-4">
        <Field>
          <FieldLabel>Link</FieldLabel>
          <Input value={link} onChange={(event) => setLink(event.target.value)} />
        </Field>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => save("png")}>
            Save PNG
          </Button>
          <Button size="sm" variant="outline" onClick={() => save("svg")}>
            Save SVG
          </Button>
        </div>
      </div>
    </div>
  );
}

const variants: QRVariant[] = ["square", "rounded", "dots"];

export function QRCodeShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="From a link"
        description="Change the link, and the new code opens out from the middle."
        className="flex justify-center"
      >
        <LinkToCode />
      </Demo>
      <Demo title="Styles" description="Square, rounded and dots. All three scan the same.">
        <div className="flex flex-wrap gap-6">
          {variants.map((variant) => (
            <QRCode
              key={variant}
              value="https://eira.example"
              variant={variant}
              className="size-40"
            />
          ))}
        </div>
      </Demo>
      <Demo
        title="With a logo and colours"
        description="With a logo, the code carries enough spare information to make up for what it covers. Keep the colour dark and the background light."
      >
        <div className="flex flex-wrap gap-6">
          <QRCode
            value="https://eira.example/menu"
            variant="rounded"
            logo={<Coffee />}
            color="#7c2d12"
            background="#fff7ed"
            className="size-40"
          />
          <QRCode
            value="WIFI:T:WPA;S:Guests;P:good-coffee;;"
            variant="dots"
            color="#1e3a8a"
            background="#eff6ff"
            label="QR code to join the guest Wi-Fi"
            className="size-40"
          />
        </div>
      </Demo>
    </div>
  );
}
