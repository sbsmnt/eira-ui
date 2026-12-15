import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import type { AnimatedIcon } from "@/components/ui/animated-icon";
import { ArrowRight } from "./arrow-right";
import { Bell } from "./bell";
import { Check } from "./check";
import { Copy } from "./copy";
import { Download } from "./download";
import { ExternalLink } from "./external-link";
import { Eye } from "./eye";
import { Heart } from "./heart";
import { Lock } from "./lock";
import { Moon } from "./moon";
import { Plus } from "./plus";
import { RefreshCw } from "./refresh-cw";
import { Search } from "./search";
import { Send } from "./send";
import { Settings } from "./settings";
import { Sparkles } from "./sparkles";
import { Sun } from "./sun";
import { Trash2 } from "./trash-2";

const icons: Record<string, AnimatedIcon> = {
  "arrow-right": ArrowRight,
  bell: Bell,
  check: Check,
  copy: Copy,
  download: Download,
  "external-link": ExternalLink,
  eye: Eye,
  heart: Heart,
  lock: Lock,
  moon: Moon,
  plus: Plus,
  "refresh-cw": RefreshCw,
  search: Search,
  send: Send,
  settings: Settings,
  sparkles: Sparkles,
  sun: Sun,
  "trash-2": Trash2,
};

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

    expect(files.sort()).toEqual(Object.keys(icons).sort());
    for (const name of files) {
      const item = registry.items.find((entry) => entry.name === `icon-${name}`);
      expect(item, `registry item icon-${name}`).toBeDefined();
      expect(item?.files[0]?.target).toBe(`@ui/icons/${name}.tsx`);
      expect(item?.registryDependencies).toContain("@eira/animated-icon");
    }
  });
});
