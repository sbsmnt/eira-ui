import { render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import type * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegendContent,
  ChartTooltipContent,
  useChartAnimation,
} from "./chart";

// jsdom has no layout, so ResponsiveContainer would measure 0×0 and draw nothing.
vi.mock("recharts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("recharts")>()),
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const config = {
  desktop: { label: "Desktop", color: "var(--chart-1)" },
  mobile: { label: "Mobile", theme: { light: "#111", dark: "#eee" } },
} satisfies ChartConfig;

/** Renders chart parts inside a container's context, without drawing a Recharts chart. */
function InChart({ children }: { children: React.ReactNode }) {
  return (
    <ChartContainer config={config}>
      <div>{children}</div>
    </ChartContainer>
  );
}

describe("ChartContainer", () => {
  it("writes each series colour as a scoped variable, with dark-mode overrides", () => {
    const { container } = render(<InChart>chart</InChart>);
    const root = container.querySelector("[data-slot=chart]");
    const id = root?.getAttribute("data-chart");
    const css = container.querySelector("style")?.textContent ?? "";
    expect(css).toContain(`[data-chart=${id}]`);
    expect(css).toContain("--color-desktop: var(--chart-1);");
    expect(css).toContain("--color-mobile: #111;");
    expect(css).toContain(`.dark [data-chart=${id}]`);
    expect(css).toContain("--color-mobile: #eee;");
  });
});

describe("ChartTooltipContent", () => {
  const payload = [
    { dataKey: "desktop", name: "desktop", value: 1200, color: "red", graphicalItemId: "a" },
    { dataKey: "mobile", name: "mobile", value: 300, color: "blue", graphicalItemId: "b" },
  ];

  it("labels rows from the config and can show a total", () => {
    render(
      <InChart>
        <ChartTooltipContent active payload={payload} label="March" showTotal />
      </InChart>,
    );
    expect(screen.getByText("March")).toBeInTheDocument();
    expect(screen.getByText("Desktop")).toBeInTheDocument();
    expect(screen.getByText("Mobile")).toBeInTheDocument();
    expect(screen.getByText((1200).toLocaleString())).toBeInTheDocument();
    expect(screen.getByText((1500).toLocaleString())).toBeInTheDocument();
  });

  it("renders nothing while inactive", () => {
    const { container } = render(
      <InChart>
        <ChartTooltipContent active={false} payload={payload} />
      </InChart>,
    );
    expect(container.querySelector("[data-slot=chart-tooltip]")).toBeNull();
  });
});

describe("ChartLegendContent", () => {
  it("toggles series when given onSeriesToggle", async () => {
    const onSeriesToggle = vi.fn();
    render(
      <InChart>
        <ChartLegendContent
          payload={[
            { value: "desktop", dataKey: "desktop", color: "red" },
            { value: "mobile", dataKey: "mobile", color: "blue" },
          ]}
          hiddenKeys={["mobile"]}
          onSeriesToggle={onSeriesToggle}
        />
      </InChart>,
    );
    expect(screen.getByRole("button", { name: "Desktop" })).toHaveAttribute("aria-pressed", "true");
    const mobile = screen.getByRole("button", { name: "Mobile" });
    expect(mobile).toHaveAttribute("aria-pressed", "false");
    await userEvent.setup().click(mobile);
    expect(onSeriesToggle).toHaveBeenCalledWith("mobile");
  });
});

describe("useChartAnimation", () => {
  it("staggers series and turns off under reduced motion", () => {
    expect(renderHook(() => useChartAnimation(2)).result.current).toMatchObject({
      isAnimationActive: true,
      animationBegin: 240,
    });
    const { result } = renderHook(() => useChartAnimation(), {
      wrapper: ({ children }) => <MotionConfig reducedMotion="always">{children}</MotionConfig>,
    });
    expect(result.current.isAnimationActive).toBe(false);
  });
});
