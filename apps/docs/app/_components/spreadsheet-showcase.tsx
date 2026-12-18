"use client";

import { evaluateSheet, type SheetCells, Spreadsheet } from "@eira/ui/components/spreadsheet";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const festival: SheetCells = {
  A1: "Film nights",
  B1: "Nights",
  C1: "Seats",
  D1: "Sold",
  E1: "Price",
  F1: "Income",
  A2: "Harbour",
  B2: "4",
  C2: "220",
  D2: "85%",
  E2: "8.5",
  F2: "=B2*C2*D2*E2",
  A3: "Market square",
  B3: "2",
  C3: "400",
  D3: "70%",
  E3: "6",
  F3: "=B3*C3*D3*E3",
  A4: "Rooftop",
  B4: "6",
  C4: "90",
  D4: "95%",
  E4: "12",
  F4: "=B4*C4*D4*E4",
  A6: "Income",
  F6: "=SUM(F2:F4)",
  A7: "Screens and sound",
  F7: "9800",
  A8: "Films",
  F8: "4200",
  A9: "Left over",
  F9: "=F6-F7-F8",
  A10: "Worth doing?",
  F10: '=IF(F9>0, "Yes", "Not yet")',
};

const euros = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;
const percent = { style: "percent" } as const;

function Quote() {
  const [cells, setCells] = useState<SheetCells>({
    A1: "Hours",
    B1: "32",
    A2: "Rate",
    B2: "45",
    A3: "Discount",
    B3: "10%",
    A4: "Total",
    B4: "=ROUND(B1*B2*(1-B3), 2)",
  });
  const total = evaluateSheet(cells)("B4");
  return (
    <div className="grid w-full max-w-md gap-4">
      <Spreadsheet
        value={cells}
        onValueChange={setCells}
        rows={5}
        columns={3}
        columnWidths={{ A: 140 }}
        formats={{ B2: euros, B3: percent, B4: euros }}
        label="Quote"
      />
      <p className="text-sm text-muted-foreground">
        The quote comes to{" "}
        <span className="font-medium text-foreground tabular-nums">
          {typeof total === "number"
            ? total.toLocaleString("en", { style: "currency", currency: "EUR" })
            : "nothing yet"}
        </span>
      </p>
    </div>
  );
}

export function SpreadsheetShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="A budget"
        description="Change a number and the rest follows. Select a few cells and they're added up below."
        className="block"
      >
        <Spreadsheet
          defaultValue={festival}
          rows={16}
          columns={8}
          columnWidths={{ A: 152, B: 72, C: 72, D: 72, E: 72 }}
          formats={{ D: percent, E: { style: "currency", currency: "EUR" }, F: euros }}
          label="Festival budget"
        />
      </Demo>
      <Demo
        title="Inside something else"
        description="The results are yours to use: evaluateSheet works them out outside the sheet too."
      >
        <Quote />
      </Demo>
      <Demo
        title="Carrying on"
        description="Select the first cells of a line and drag the corner down. Series go on, and formulas follow."
        className="block"
      >
        <Spreadsheet
          defaultValue={{
            A1: "Week",
            B1: "Saved",
            C1: "So far",
            A2: "1",
            A3: "2",
            B2: "25",
            B3: "25",
            C2: "=SUM(B$2:B2)",
          }}
          rows={10}
          columns={6}
          formulaBar={false}
          label="Savings"
        />
      </Demo>
      <Demo
        title="Read only"
        description="Still easy to look around and copy from, with nothing to break."
        className="block"
      >
        <Spreadsheet
          readOnly
          defaultValue={{
            A1: "Size",
            B1: "Chest",
            C1: "Length",
            A2: "Small",
            B2: "96",
            C2: "68",
            A3: "Medium",
            B3: "102",
            C3: "70",
            A4: "Large",
            B4: "108",
            C4: "72",
          }}
          rows={4}
          columns={3}
          className="max-w-md"
          label="Sizes in centimetres"
        />
      </Demo>
    </div>
  );
}
