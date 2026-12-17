"use client";

import { Funnel } from "@eira/ui/components/funnel";
import { ToggleGroup, ToggleGroupItem } from "@eira/ui/components/toggle";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const campaigns = {
  spring: [
    { name: "Sent", value: 24000 },
    { name: "Delivered", value: 23350 },
    { name: "Opened", value: 10480 },
    { name: "Clicked", value: 2620 },
    { name: "Bought", value: 486 },
  ],
  newsletter: [
    { name: "Sent", value: 24000 },
    { name: "Delivered", value: 23410 },
    { name: "Opened", value: 7920 },
    { name: "Clicked", value: 1140 },
    { name: "Bought", value: 152 },
  ],
};

function Campaign() {
  const [campaign, setCampaign] = useState<"spring" | "newsletter">("spring");
  return (
    <div className="grid w-full max-w-2xl gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm font-medium">Email campaign</p>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          aria-label="Campaign"
          value={campaign}
          onValueChange={(next: string) => next && setCampaign(next as "spring" | "newsletter")}
        >
          <ToggleGroupItem value="spring">Spring sale</ToggleGroupItem>
          <ToggleGroupItem value="newsletter">Newsletter</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <Funnel
        label={campaign === "spring" ? "Spring sale campaign" : "Newsletter campaign"}
        data={campaigns[campaign]}
      />
    </div>
  );
}

export function FunnelShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Email campaign"
        description="From sent to bought. Beside each stage, its share of everyone sent; between stages, how many went on and how many were lost. Switch campaigns to compare."
      >
        <Campaign />
      </Demo>
      <Demo
        title="Checkout"
        description="Any series of steps works, here a shop's checkout, in another chart colour."
      >
        <Funnel
          className="w-full max-w-2xl"
          label="Checkout"
          color="var(--chart-2)"
          data={[
            { name: "Viewed a product", value: 8600 },
            { name: "Added to cart", value: 2150 },
            { name: "Started checkout", value: 1290 },
            { name: "Paid", value: 970 },
          ]}
        />
      </Demo>
      <Demo
        title="Just the stages"
        description="hideConversion leaves only the bars and their numbers."
      >
        <Funnel
          className="w-full max-w-2xl"
          label="Sign-ups"
          hideConversion
          color="var(--chart-5)"
          data={[
            { name: "Visited", value: 5200 },
            { name: "Signed up", value: 1300 },
            { name: "Confirmed email", value: 1040 },
          ]}
        />
      </Demo>
    </div>
  );
}
