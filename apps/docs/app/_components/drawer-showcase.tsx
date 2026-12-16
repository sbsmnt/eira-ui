"use client";

import { Badge } from "@eira/ui/components/badge";
import { Button } from "@eira/ui/components/button";
import { Checkbox } from "@eira/ui/components/checkbox";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  type DrawerSide,
  DrawerTitle,
  DrawerTrigger,
} from "@eira/ui/components/drawer";
import { Field, FieldLabel } from "@eira/ui/components/field";
import { Slider } from "@eira/ui/components/slider";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const categories = ["Buttons", "Inputs", "Overlays", "Navigation", "Feedback", "Layout", "Data"];

function FiltersDemo() {
  const [chosen, setChosen] = useState<string[]>(["Overlays"]);
  const [price, setPrice] = useState([0, 60]);
  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button variant="outline">
          <SlidersHorizontal /> Filters
          {chosen.length > 0 && (
            <Badge size="sm" variant="soft">
              {chosen.length}
            </Badge>
          )}
        </Button>
      </DrawerTrigger>
      <DrawerContent className="mx-auto max-w-lg">
        <DrawerHeader>
          <DrawerTitle>Filters</DrawerTitle>
          <DrawerDescription>Drag the sheet down, or flick it, to close.</DrawerDescription>
        </DrawerHeader>
        <DrawerBody className="grid gap-6">
          <fieldset className="grid gap-2.5">
            <legend className="mb-2.5 text-sm font-medium">Category</legend>
            {categories.map((category) => (
              <Field key={category} className="flex items-center gap-2.5">
                <Checkbox
                  checked={chosen.includes(category)}
                  onCheckedChange={(checked) =>
                    setChosen((current) =>
                      checked ? [...current, category] : current.filter((c) => c !== category),
                    )
                  }
                />
                <FieldLabel className="font-normal">{category}</FieldLabel>
              </Field>
            ))}
          </fieldset>
          <Field>
            <FieldLabel>Price</FieldLabel>
            <Slider
              value={price}
              onValueChange={setPrice}
              max={100}
              step={5}
              showValue
              formatValue={(value) => `€${value}`}
              thumbLabels={["Minimum price", "Maximum price"]}
            />
          </Field>
        </DrawerBody>
        <DrawerFooter className="flex-row justify-end">
          <Button variant="ghost" onClick={() => setChosen([])}>
            Clear
          </Button>
          <DrawerClose asChild>
            <Button>Show results</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

const sides: { side: DrawerSide; icon: typeof ArrowUp }[] = [
  { side: "left", icon: ArrowRight },
  { side: "right", icon: ArrowLeft },
  { side: "top", icon: ArrowDown },
  { side: "bottom", icon: ArrowUp },
];

function SidesDemo() {
  return sides.map(({ side, icon: Icon }) => (
    <Drawer key={side} side={side}>
      <DrawerTrigger asChild>
        <Button variant="outline" size="sm">
          <Icon /> {side[0]?.toUpperCase() + side.slice(1)}
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>From the {side}</DrawerTitle>
          <DrawerDescription>
            Drag it back towards the {side} edge to close it, or press Escape.
          </DrawerDescription>
        </DrawerHeader>
        <DrawerBody className="text-sm text-muted-foreground">
          Side drawers suit navigation and detail panes; top and bottom sheets suit short tasks on
          small screens.
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose asChild>
            <Button variant="secondary">Close</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  ));
}

export function DrawerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Bottom sheet"
        description="Drag it down to close: past a third of the way, or a quick flick. Less than that springs back. The page behind brightens as you drag."
      >
        <FiltersDemo />
      </Demo>
      <Demo
        title="Sides"
        description="It slides in from any edge. Side drawers have no handle, but drag the same way."
      >
        <SidesDemo />
      </Demo>
    </div>
  );
}
