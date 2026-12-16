import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import type { AnimatedIcon } from "@/components/ui/animated-icon";
import { Bell } from "./bell";
import { Heart } from "./heart";

// Every icon in this folder, hand-made and generated alike.
const iconsDir = resolve(process.cwd(), "src/components/ui/icons");
const iconNames = readdirSync(iconsDir)
  .filter((file) => file.endsWith(".tsx") && !file.endsWith(".test.tsx"))
  .map((file) => file.replace(/\.tsx$/, ""))
  .sort();
const icons: Record<string, AnimatedIcon> = Object.fromEntries(
  await Promise.all(
    iconNames.map(async (name) => {
      const module: Record<string, AnimatedIcon> = await import(`./${name}.tsx`);
      const [Icon] = Object.values(module);
      if (!Icon) throw new Error(`icons/${name}.tsx exports nothing`);
      return [name, Icon] as const;
    }),
  ),
);

const iconSvg = (container: HTMLElement) =>
  container.querySelector<SVGSVGElement>('[data-slot="animated-icon"]');

describe("animated icons", () => {
  it.each(Object.entries(icons))("%s renders a decorative 24×24 Lucide-style SVG", (name, Icon) => {
    const { container } = render(<Icon />);
    const svg = iconSvg(container);
    expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveClass("eira-icon", `eira-icon-${name}`);
    expect(svg).toHaveAttribute("data-state", "idle");
    expect(Icon.animations[0]).toBe("default");
    expect(Icon.animations).toContain("draw");
  });

  it.each(Object.entries(icons))("%s plays each of its animations", (_name, Icon) => {
    for (const animation of Icon.animations) {
      const { container, unmount } = render(<Icon animate animation={animation} loop />);
      expect(iconSvg(container)).toHaveAttribute("data-state", "animating");
      unmount();
    }
  });

  it("plays while the button around it is hovered, and stops when it leaves", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <button type="button">
        <Bell /> Notifications
      </button>,
    );
    const svg = iconSvg(container);
    await user.hover(screen.getByRole("button", { name: "Notifications" }));
    expect(svg).toHaveAttribute("data-state", "animating");
    await user.unhover(screen.getByRole("button", { name: "Notifications" }));
    expect(svg).toHaveAttribute("data-state", "idle");
  });

  it("plays on its own hover when nothing around it is interactive", async () => {
    const user = userEvent.setup();
    const { container } = render(<Bell />);
    const svg = iconSvg(container);
    if (!svg) throw new Error("no svg");
    await user.hover(svg);
    expect(svg).toHaveAttribute("data-state", "animating");
  });

  it("ignores hover on a disabled button", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <button type="button" aria-disabled="true">
        <Bell /> Notifications
      </button>,
    );
    await user.hover(screen.getByRole("button"));
    expect(iconSvg(container)).toHaveAttribute("data-state", "idle");
  });

  it("plays while pressed with animateOn='tap', with pointer or keyboard", async () => {
    const { container } = render(
      <button type="button">
        <Heart animateOn="tap" /> Like
      </button>,
    );
    const button = screen.getByRole("button");
    const svg = iconSvg(container);
    fireEvent.pointerEnter(button);
    expect(svg).toHaveAttribute("data-state", "idle");
    fireEvent.pointerDown(button);
    expect(svg).toHaveAttribute("data-state", "animating");
    fireEvent.pointerUp(button);
    expect(svg).toHaveAttribute("data-state", "idle");
    fireEvent.keyDown(button, { key: "Enter" });
    expect(svg).toHaveAttribute("data-state", "animating");
    fireEvent.keyUp(button, { key: "Enter" });
    expect(svg).toHaveAttribute("data-state", "idle");
  });

  it("follows the animate prop, whatever the pointer does", async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(<Bell animate animation="ring" loop />);
    const svg = iconSvg(container);
    expect(svg).toHaveAttribute("data-state", "animating");
    expect(svg).toHaveAttribute("data-animation", "ring");
    rerender(<Bell animate={false} />);
    if (!svg) throw new Error("no svg");
    await user.hover(svg);
    expect(svg).toHaveAttribute("data-state", "idle");
  });

  it("stays still under reduced motion", async () => {
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <Bell animate />
      </MotionConfig>,
    );
    expect(iconSvg(container)).toHaveAttribute("data-state", "idle");
  });

  it("becomes an image when labelled", () => {
    render(<Bell aria-label="Notifications" />);
    const svg = screen.getByRole("img", { name: "Notifications" });
    expect(svg).not.toHaveAttribute("aria-hidden");
  });

  it("has a registry item for every icon file", () => {
    const root = resolve(process.cwd(), "../..");
    const registry = JSON.parse(readFileSync(resolve(root, "registry.json"), "utf8")) as {
      items: {
        name: string;
        files: { path: string; target: string }[];
        registryDependencies?: string[];
      }[];
    };
    const files = readdirSync(resolve(process.cwd(), "src/components/ui/icons"))
      .filter((file) => file.endsWith(".tsx") && !file.endsWith(".test.tsx"))
      .map((file) => file.replace(/\.tsx$/, ""));

    expect(files.sort()).toEqual(iconNames);
    for (const name of files) {
      const item = registry.items.find((entry) => entry.name === `icon-${name}`);
      expect(item, `registry item icon-${name}`).toBeDefined();
      expect(item?.files[0]?.target).toBe(`@ui/icons/${name}.tsx`);
      expect(item?.registryDependencies).toContain("@eira/animated-icon");
    }
  });
});
