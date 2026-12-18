"use client";

import {
  PricingComparison,
  type PricingComparisonGroup,
  type PricingPlan,
  PricingTable,
} from "@eira/ui/components/pricing-table";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const plans: PricingPlan[] = [
  {
    id: "solo",
    name: "Solo",
    description: "For trying things out.",
    price: 0,
    action: "Start for free",
    features: ["2 projects", "1 GB of files", { label: "Shared calendar", included: false }],
  },
  {
    id: "team",
    name: "Team",
    description: "For people who work together every day.",
    price: { monthly: 12, yearly: 120 },
    highlighted: true,
    badge: "Most popular",
    features: ["Unlimited projects", "100 GB of files", "Shared calendar", "Guest access"],
  },
  {
    id: "studio",
    name: "Studio",
    description: "For several teams under one roof.",
    price: { monthly: 29, yearly: 295 },
    features: ["Everything in Team", "1 TB of files", "Roles and permissions", "Help by phone"],
  },
];

const groups: PricingComparisonGroup[] = [
  {
    title: "Work",
    features: [
      { label: "Projects", values: { solo: "2", team: "Unlimited", studio: "Unlimited" } },
      { label: "Files", values: { solo: "1 GB", team: "100 GB", studio: "1 TB" } },
      { label: "Shared calendar", values: { team: true, studio: true } },
    ],
  },
  {
    title: "People",
    features: [
      {
        label: "Guests",
        description: "They see only what you share.",
        values: { team: "10", studio: "Unlimited" },
      },
      { label: "Roles and permissions", values: { studio: true } },
    ],
  },
];

function Plans() {
  const [picked, setPicked] = useState("");
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <PricingTable
        plans={plans}
        currency="EUR"
        onSelect={(plan, period) => setPicked(`${plan.name}, paid ${period}`)}
      />
      <p role="status" className="min-h-5 text-center text-sm text-muted-foreground">
        {picked && `You picked ${picked}.`}
      </p>
    </div>
  );
}

export function PricingTableShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Monthly or yearly"
        description="Switch to yearly, and the prices roll down. The saving is worked out for you."
        className="block"
      >
        <Plans />
      </Demo>
      <Demo
        title="Comparison"
        description="Every detail, plan by plan. On a phone it scrolls sideways and the names stay put."
        className="block"
      >
        <PricingComparison plans={plans} groups={groups} />
      </Demo>
      <Demo
        title="For someone who has a plan"
        description="Marks the current one. A price can also be words."
        className="block"
      >
        <PricingTable
          currency="EUR"
          currentPlan="team"
          plans={[
            { id: "team", name: "Team", price: 12, features: ["Unlimited projects"] },
            {
              id: "company",
              name: "Company",
              price: "Let's talk",
              action: "Get in touch",
              href: "#contact",
              highlighted: true,
              features: ["Single sign-on", "Your own contract"],
            },
          ]}
        />
      </Demo>
    </div>
  );
}
