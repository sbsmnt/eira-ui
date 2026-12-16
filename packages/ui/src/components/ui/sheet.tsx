"use client";

import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  type DrawerContentProps,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  type DrawerProps,
  type DrawerSide,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";

/**
 * A side panel for settings, details or navigation, sliding in from the right by default.
 * It's Drawer under shadcn's Sheet names, so it can be dragged back to its edge to close,
 * as well as closed with Escape, a click outside or SheetClose.
 *
 *   <Sheet>
 *     <SheetTrigger asChild><Button>Edit profile</Button></SheetTrigger>
 *     <SheetContent>
 *       <SheetHeader><SheetTitle>Edit profile</SheetTitle></SheetHeader>
 *       <SheetBody>…</SheetBody>
 *       <SheetFooter>…</SheetFooter>
 *     </SheetContent>
 *   </Sheet>
 */

type SheetProps = DrawerProps;

function Sheet({ side = "right", ...props }: SheetProps) {
  return <Drawer side={side} {...props} />;
}

export {
  DrawerBody as SheetBody,
  DrawerClose as SheetClose,
  DrawerContent as SheetContent,
  type DrawerContentProps as SheetContentProps,
  DrawerDescription as SheetDescription,
  DrawerFooter as SheetFooter,
  DrawerHeader as SheetHeader,
  type DrawerSide as SheetSide,
  DrawerTitle as SheetTitle,
  DrawerTrigger as SheetTrigger,
  Sheet,
  type SheetProps,
};
