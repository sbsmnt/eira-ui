"use client";

import { Button } from "@eira/ui/components/button";
import { Checkbox } from "@eira/ui/components/checkbox";
import { Label } from "@eira/ui/components/label";
import { type Signature, SignaturePad } from "@eira/ui/components/signature-pad";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function Agreement() {
  const [signature, setSignature] = useState<Signature | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [sent, setSent] = useState<Signature | null>(null);

  return (
    <form
      className="grid w-full max-w-xl gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(signature);
      }}
    >
      <SignaturePad label="Your signature" onSignatureChange={setSignature} />
      <div className="flex items-center gap-2">
        <Checkbox
          id="agree"
          checked={agreed}
          onCheckedChange={(value) => setAgreed(value === true)}
        />
        <Label htmlFor="agree">I agree to the rental terms</Label>
      </div>
      <div className="flex items-center gap-4">
        <Button type="submit" disabled={!signature || !agreed}>
          Sign agreement
        </Button>
        {sent && (
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            Signed as
            {/* biome-ignore lint/performance/noImgElement: shows the SVG the pad gave back */}
            <img
              alt={sent.kind === "typed" ? "Typed signature" : "Drawn signature"}
              src={`data:image/svg+xml;utf8,${encodeURIComponent(sent.svg.replace(/currentColor/g, "#1e293b"))}`}
              className="h-10 w-32 rounded-md border bg-white object-contain p-1"
            />
          </span>
        )}
      </div>
    </form>
  );
}

export function SignaturePadShowcase() {
  return (
    <div className="grid gap-6">
      <Demo
        title="Sign an agreement"
        description="Draw with a mouse, finger or pen: strokes are smoothed and thin out when you move fast. Undo rubs out the last one. Type turns your name into a handwritten signature, for anyone who can't draw. The form gets the signature back as SVG."
      >
        <Agreement />
      </Demo>
    </div>
  );
}
